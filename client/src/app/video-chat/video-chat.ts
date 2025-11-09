import { Component, ElementRef, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { VideoChatService } from '../services/video-chat';

@Component({
  selector: 'app-video-chat',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
  <div class="relative h-full w-full">
    <video class="w-32 absolute right-5 top-4 h-52 object-cover border-red-500 border-2 rounded-lg"
      #localVideo autoplay playsInline muted></video>

    <video class="w-full h-full object-cover bg-slate-800"
      #remoteVideo autoplay playsInline></video>

    <div class="absolute bottom-10 left-0 right-0 z-50 flex justify-center space-x-3 p-4">
      <ng-container *ngIf="signalRService.incomingCall">
        <button class="bg-green-500 flex items-center gap-2 hover:bg-gray-700 shadow-xl text-white font-bold py-2 px-4 rounded-full"
          (click)="acceptCall()">
          <mat-icon>call</mat-icon> Accept
        </button>
        <button class="bg-red-500 flex items-center gap-2 hover:bg-gray-700 shadow-xl text-white font-bold py-2 px-4 rounded-full"
          (click)="declineCall()">
          <mat-icon>call_end</mat-icon> Decline
        </button>
      </ng-container>

      <ng-container *ngIf="!signalRService.incomingCall && !signalRService.iscallActive">
        <button class="bg-green-500 flex items-center gap-2 hover:bg-gray-700 shadow-xl text-white font-bold py-2 px-4 rounded-full"
          (click)="startCall()">
          <mat-icon>call</mat-icon> Start Call
        </button>
      </ng-container>

      <ng-container *ngIf="signalRService.iscallActive">
        <button class="bg-red-500 flex items-center gap-2 hover:bg-red-900 shadow-xl text-white font-bold py-2 px-4 rounded-full"
          (click)="endCall()">
          <mat-icon>call_end</mat-icon> End Call
        </button>
      </ng-container>
    </div>
  </div>
  `,
  styles: [``]
})
export class VideoChat implements OnInit, OnDestroy {
  @ViewChild('localVideo') localVideo!: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') remoteVideo!: ElementRef<HTMLVideoElement>;

  private peerConnection!: RTCPeerConnection;
  private localStream?: MediaStream;
  private pendingCandidates: RTCIceCandidateInit[] = [];

  private answerSub?: Subscription;
  private iceSub?: Subscription;

  signalRService = inject(VideoChatService);
  dialogRef = inject(MatDialogRef<VideoChat>);

  async ngOnInit() {
    // Ensure hub connection
    try {
      await this.signalRService.startConnection();
    } catch (e) {
      console.warn('SignalR start failed', e);
    }

    // Initialize peer and local stream once
    this.setupPeerConnection();
    await this.createOrReuseLocalStream();
    this.setupSignalListeners();
  }

  ngOnDestroy(): void {
    this.cleanupAll();
  }

  // ----------------------
  // SIGNAL LISTENERS
  // ----------------------
  private setupSignalListeners() {
    // unsubscribe previous subs (defensive)
    this.answerSub?.unsubscribe();
    this.iceSub?.unsubscribe();

    // Answer handler
    this.answerSub = this.signalRService.answerReceived.subscribe(async (data) => {
      if (!data?.answer) return;
      try {
        const state = this.peerConnection.signalingState;
        // Only set answer when appropriate
        if (state === 'have-local-offer' || state === 'have-remote-offer' || state !== 'stable') {
          await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
          await this.flushPendingCandidates();
        } else {
          console.warn('Ignored remote answer — signalingState =', state);
        }
      } catch (err) {
        console.error('Failed to set remote description (answer):', err);
      }
    });

    // ICE candidates handler (queue until remoteDescription exists)
    this.iceSub = this.signalRService.iceCandidateReceived.subscribe(async (data) => {
      if (!data?.candidate) return;
      const candidateInit = data.candidate as RTCIceCandidateInit;
      try {
        if (this.peerConnection.remoteDescription && this.peerConnection.remoteDescription.type) {
          await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidateInit));
        } else {
          this.pendingCandidates.push(candidateInit);
        }
      } catch (err) {
        console.error('Error adding ICE candidate:', err);
      }
    });

    // make sure server callended handler is fresh
    try {
      this.signalRService.hubConnection?.off('CallEnded');
      this.signalRService.hubConnection?.on('CallEnded', () => this.endCall());
    } catch (e) {
      // ignore if hub not ready
    }
  }

  // ----------------------
  // PEER CONNECTION
  // ----------------------
  private setupPeerConnection() {
    // clean old if exists
    try {
      if (this.peerConnection) {
        this.peerConnection.ontrack = null;
        this.peerConnection.onicecandidate = null;
        this.peerConnection.close();
      }
    } catch { /* ignore */ }

    this.peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun.services.mozilla.com' }
      ]
    });

    this.peerConnection.onicecandidate = (ev) => {
      if (ev.candidate) {
        try {
          // best-effort — service handles invoke errors
          this.signalRService.sendIceCandidate(this.signalRService.remoteUserId, ev.candidate);
        } catch (err) {
          console.error('sendIceCandidate error', err);
        }
      }
    };

    this.peerConnection.ontrack = (ev) => {
      if (ev.streams && ev.streams[0]) {
        this.remoteVideo.nativeElement.srcObject = ev.streams[0];
      } else {
        const ms = new MediaStream();
        if (ev.track) ms.addTrack(ev.track);
        this.remoteVideo.nativeElement.srcObject = ms;
      }
    };
  }

  private async createOrReuseLocalStream() {
    if (this.localStream && this.localStream.getTracks().length) {
      this.localVideo.nativeElement.srcObject = this.localStream;
      // attach tracks to current peer if missing
      this.localStream.getTracks().forEach(track => {
        const exists = this.peerConnection.getSenders().some(s => s.track === track);
        if (!exists) {
          try { this.peerConnection.addTrack(track, this.localStream!); } catch {}
        }
      });
      return;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      this.localVideo.nativeElement.srcObject = this.localStream;
      this.localStream.getTracks().forEach(track => {
        try { this.peerConnection.addTrack(track, this.localStream!); } catch (e) { console.warn(e); }
      });
    } catch (err) {
      console.error('getUserMedia failed:', err);
    }
  }

  private async flushPendingCandidates() {
    if (!this.pendingCandidates.length) return;
    for (const c of this.pendingCandidates) {
      try {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(c));
      } catch (err) {
        console.warn('Queued addIceCandidate failed:', err);
      }
    }
    this.pendingCandidates = [];
  }

  // Reset peer connection but reuse camera stream if possible
  private async resetPeerConnection() {
    try {
      if (this.peerConnection) {
        this.peerConnection.ontrack = null;
        this.peerConnection.onicecandidate = null;
        this.peerConnection.close();
      }
    } catch (e) { /* ignore */ }

    this.setupPeerConnection();
    await this.createOrReuseLocalStream();
    this.pendingCandidates = [];
    // re-setup listeners (safe unsubscribe/subscribe)
    this.setupSignalListeners();
  }

  // ----------------------
  // CALL CONTROLS
  // ----------------------
  async startCall() {
    // prepare fresh PC and local stream
    await this.resetPeerConnection();

    this.signalRService.iscallActive = true;

    try {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);
      await this.signalRService.sendOffer(this.signalRService.remoteUserId, offer);
    } catch (err) {
      console.error('startCall error:', err);
    }
  }

  async acceptCall() {
    // prepare fresh PC and local stream
    await this.resetPeerConnection();

    this.signalRService.incomingCall = false;
    this.signalRService.iscallActive = true;

    const offer = this.signalRService.offerReceived.value?.offer;
    if (!offer) {
      console.warn('No offer to accept');
      return;
    }

    try {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      await this.flushPendingCandidates();

      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);
      await this.signalRService.sendAnswer(this.signalRService.remoteUserId, answer);
    } catch (err) {
      console.error('acceptCall error:', err);
    }
  }

  declineCall() {
    try { this.signalRService.sendEndCall(this.signalRService.remoteUserId); } catch {}
    this.cleanupAll();
    try { this.dialogRef.close(); } catch {}
  }

  async endCall() {
    try { await this.signalRService.sendEndCall(this.signalRService.remoteUserId); } catch {}
    this.cleanupAll();
    try { this.dialogRef.close(); } catch {}
  }

  // ----------------------
  // CLEANUP
  // ----------------------
  private cleanupAll() {
    this.signalRService.iscallActive = false;
    this.signalRService.incomingCall = false;
    this.signalRService.remoteUserId = '';

    try { this.peerConnection?.close(); } catch (e) { /* ignore */ }

    if (this.localStream) {
      try { this.localStream.getTracks().forEach(t => t.stop()); } catch {}
      this.localStream = undefined;
    }

    try { this.localVideo.nativeElement.srcObject = null; } catch {}
    try { this.remoteVideo.nativeElement.srcObject = null; } catch {}

    this.answerSub?.unsubscribe();
    this.iceSub?.unsubscribe();
    this.pendingCandidates = [];

    // remove CallEnded listener to avoid duplicate handling
    try {
      this.signalRService.hubConnection?.off('CallEnded');
    } catch {}
  }
}
