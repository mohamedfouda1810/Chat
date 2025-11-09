import { AfterViewChecked, Component, ElementRef, inject, OnInit, ViewChild, viewChild } from '@angular/core';
import { AuthService } from '../../services/auth-service';
import { Chat } from '../../services/chat';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-chat-box',
  imports: [MatProgressSpinnerModule, MatIconModule, DatePipe],
  templateUrl: './chat-box.html',
  styles: [`
   .chat-box{
     scroll-behavior:smooth;
    overflow:hidden;
    padding:10px;
    background-color:#f5f5f5;
    display:flex;
    flex-direction:column;
    box-shadow:0 0 10px rgba(0,0,0,0.1);
    height:70vh;
    border-radius:5px;
    overflow-y:scroll;
}
    .chat-box::-webkit-scrollbar{
      width:5px;
      transition:width 0.3s;
    }
    .chat-box:hover::-webkit-scrollbar{
      width:5px;

    }
    .chat-box::-webkit-scrollbar-track{
      background-color:transparent;
      border-radius:10px;
    }
    .chat-box:hover::-webkit-scrollbar-thumb{
      background:gray;
      border-radius:10px;

    }
      .chat-box::-webkit-scrollbar-thumb:hover{
      background:#555;


      }
    .chat-icon{
      width:40px;
      height:40px;
      font-size:48px;


    }
    
    `]
})
export class ChatBox implements AfterViewChecked {
  @ViewChild('chatBox', { read: ElementRef }) public chatBox?: ElementRef;
  authService = inject(AuthService); 
  chatService = inject(Chat);
  
  currentPage = 1;

  ngOnInit(): void {
    // Component initialization
  }

  loadMoreMessages() {
    this.currentPage++;
    this.chatService.loadMessages(this.currentPage);
    this.scrollTop();
  }

ngAfterViewChecked(): void {
  if (this.chatService.autoScrollEnabled() && !this.chatService.isLoading()) {
    this.scrollToBottom();
  }
}


  scrollToBottom() {
    this.chatService.autoScrollEnabled.set(true);
    this.chatBox!.nativeElement.scrollTo({
      top: this.chatBox!.nativeElement.scrollHeight,
      behavior:'smooth'
    })
  }
  scrollTop() {
    this.chatService.autoScrollEnabled.set(false);
    this.chatBox!.nativeElement.scrollTo({
      top:0,
      behavior:'smooth'
    })
  }
}