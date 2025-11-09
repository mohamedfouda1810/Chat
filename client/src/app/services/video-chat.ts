import { inject, Injectable } from '@angular/core';
import { HubConnection, HubConnectionBuilder } from '@microsoft/signalr';
import { AuthService } from './auth-service';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class VideoChatService {
  private hubUrl = 'http://localhost:5000/hubs/video';
  public hubConnection!: HubConnection;
  private authService = inject(AuthService);

  public offerReceived = new BehaviorSubject<{ senderId: string, offer: RTCSessionDescriptionInit } | null>(null);
  public answerReceived = new BehaviorSubject<{ senderId: string, answer: RTCSessionDescription } | null>(null);
  public iceCandidateReceived = new BehaviorSubject<{ senderId: string, candidate: RTCIceCandidate } | null>(null);
  public incomingCall = false;
  public iscallActive = false;
  public remoteUserId = '';

  startConnection() {
    if (this.hubConnection?.state === 'Connected') return;

    this.hubConnection = new HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        accessTokenFactory: () => this.authService.getAccessToken
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection.start().catch(err => console.error('SignalR connection error:', err));

    this.hubConnection.on('ReceiveOffer', (senderId, offer) => {
      try {
        this.offerReceived.next({ senderId, offer: JSON.parse(offer) });
        this.incomingCall = true;
      } catch {
        console.error('Invalid offer JSON');
      }
    });

    this.hubConnection.on('ReceiveAnswer', (senderId, answer) => {
      this.answerReceived.next({ senderId, answer: JSON.parse(answer) });
    });

    this.hubConnection.on('ReceiveIceCandidate', (senderId, candidate) => {
      this.iceCandidateReceived.next({ senderId, candidate: JSON.parse(candidate) });
    });

    this.hubConnection.on('CallEnded', () => {
      this.incomingCall = false;
      this.iscallActive = false;
    });
  }

  sendOffer(receiverId: string, offer: RTCSessionDescriptionInit) {
    this.hubConnection.invoke('SendOffer', receiverId, JSON.stringify(offer));
  }

  sendAnswer(receiverId: string, answer: RTCSessionDescriptionInit) {
    this.hubConnection.invoke('SendAnswer', receiverId, JSON.stringify(answer));
  }

  sendIceCandidate(receiverId: string, candidate: RTCIceCandidate) {
    this.hubConnection.invoke('SendIceCandidate', receiverId, JSON.stringify(candidate));
  }

  sendEndCall(receiverId: string) {
    this.hubConnection.invoke('EndCall', receiverId);
  }
}
