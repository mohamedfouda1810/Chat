import { Component, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TitleCasePipe, CommonModule } from '@angular/common';
import { ChatBox } from '../chat-box/chat-box';
import { AuthService } from '../../services/auth-service';
import { Chat } from '../../services/chat';
import { MatDialog } from '@angular/material/dialog';
import { VideoChatService } from '../../services/video-chat';
import { VideoChat } from '../../video-chat/video-chat';

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [FormsModule, MatIconModule, TitleCasePipe, ChatBox, CommonModule],
  templateUrl: './chat-window.html',
  styles: ``
})
export class ChatWindow implements OnInit {
  @ViewChild('chatBox') chatContainer?: ElementRef;
  authService = inject(AuthService);
  chatService = inject(Chat);
  message = '';
  dialog = inject(MatDialog);
  typingTimer: any;
  signalRService = inject(VideoChatService);

  ngOnInit(): void {}

  sendMessage() {
    if (!this.message.trim()) return;
    this.chatService.sendMessage(this.message);
    this.message = '';
    this.scrollToBottom();
  }

  onInput() {
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => this.chatService.notifyTyping(), 500);
  }

  onKeyPress(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  private scrollToBottom() {
    if (this.chatContainer) {
      this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
    }
  }

  displayDialog(receiverId: string) {
    this.signalRService.remoteUserId = receiverId;
    this.dialog.open(VideoChat, {
      width: '400px',
      height: '600px',
      disableClose: true,
      autoFocus: false
    });
  }
}
