import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from "@angular/material/button";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../services/auth-service';
import { Router } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { Chat } from '../../services/chat';
import { User } from '../../models/user';
import { TypingIndicator } from "../typing-indicator/typing-indicator";

@Component({
  selector: 'app-chat-sidebar',
  imports: [MatButtonModule, MatIcon, MatMenuModule, MatIconModule, TitleCasePipe, TypingIndicator],
  templateUrl: './chat-sidebar.html',
  styles: ``
})
export class ChatSidebar implements OnInit {
  authService = inject(AuthService); 
  chatService = inject(Chat);
  router = inject(Router);  

  currentPage = 1;

  ngOnInit(): void {
    // FIX: Use setTimeout to ensure user data is loaded
    setTimeout(() => {
      this.initializeConnection();
    });
  }

  private initializeConnection() {
    const token = this.authService.getAccessToken;
    const currentUser = this.authService.getCurrentUser;
    
    console.log('Connection initialization:', {
      hasToken: !!token,
      hasUser: !!currentUser,
      userId: currentUser?.id
    });

    if (token && currentUser?.id) {
      console.log('Starting connection for user:', currentUser.id);
      this.chatService.startConnection(token, currentUser.id);
    } else {
      console.error('Cannot start connection: missing token or user ID');
      console.log('Token:', token);
      console.log('User:', currentUser);
      
      // If we have token but no user data, try to load it
      if (token && !currentUser) {
        this.loadUserData();
      }
    }
  }

  private loadUserData() {
    console.log('Loading user data...');
    this.authService.me().subscribe({
      next: (response) => {
        if (response.isSuccess) {
          console.log('User data loaded successfully, initializing connection');
          this.initializeConnection();
        }
      },
      error: (error) => {
        console.error('Failed to load user data:', error);
      }
    });
  }

  logout() {
    this.chatService.stopConnection(); 
    this.authService.logout();
    this.router.navigate(['/login']); 
  }

  openChatWindow(user: User) {
    this.chatService.currentopenChat.set(user);
    this.chatService.chatMessages.set([]);  
    this.chatService.isLoading.set(true);
    this.chatService.loadMessages(1);
  }
}