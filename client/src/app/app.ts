import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { VideoChatService } from './services/video-chat';
import { AuthService } from './services/auth-service';
import { VideoChat } from './video-chat/video-chat';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatSlideToggleModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('client');
  private signalService = inject(VideoChatService);
  private authService = inject(AuthService);
  private dialog = inject(MatDialog);

  ngOnInit(): void {
    const token = this.authService.getAccessToken;
    if (!token) return;

    this.signalService.startConnection();
    this.listenForIncomingOffers();
  }

  listenForIncomingOffers() {
    this.signalService.offerReceived.subscribe(data => {
      if (!data) return;
      const audio = new Audio('assets/ring.mp3');
      audio.play();

      this.signalService.remoteUserId = data.senderId;
      this.signalService.incomingCall = true;

      this.dialog.open(VideoChat, {
        width: '400px',
        height: '600px',
        disableClose: false
      });
    });
  }
}
