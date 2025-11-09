import { inject, Injectable, signal } from '@angular/core';
import { User } from '../models/user';
import { AuthService } from './auth-service';
import { HubConnection, HubConnectionBuilder, LogLevel, HubConnectionState } from '@microsoft/signalr';
import { Message } from '../models/message';

@Injectable({
  providedIn: 'root'
})
export class Chat {
  private authService = inject(AuthService);
  private hubUrl = 'http://localhost:5000/hubs/chat';  

  onlineUsers = signal<User[]>([]);
  currentopenChat = signal<User | null>(null);
  chatMessages = signal<Message[]>([]);
  isLoading = signal<boolean>(true);
  autoScrollEnabled = signal<boolean>(true);

  private hubConnection?: HubConnection;

  startConnection(token: string, senderId: string) {
    if (this.hubConnection?.state === HubConnectionState.Connected) {
      return;
    }
    if (this.hubConnection) {
      this.hubConnection.off('ReceiveMessage');
      this.hubConnection.off('ReceiveMessageList');
      this.hubConnection.off('onlineUsers');
      this.hubConnection.off('NotifyTypingToUser');
      this.hubConnection.off('Notify');
    }

    this.hubConnection = new HubConnectionBuilder()
      .withUrl(`${this.hubUrl}?senderId=${senderId}`, {
        accessTokenFactory: () => token
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)
      .build();

    this.hubConnection
      .start()
      .then(() => console.log('Connection started'))
      .catch(err => console.log('Error while starting connection: ' + err));

    this.hubConnection.on('Notify', (user: User) => {
      Notification.requestPermission().then((result) => {
        if (result == 'granted') {
          new Notification('Active Now', {
            body: user.fullName + ' is online now',
            icon: user.profileImage,
          });
        }
      });
    });

    this.hubConnection.on('onlineUsers', (users: User[]) => {
      console.log('=== ONLINE USERS FROM SERVER ===');
      console.log('Total users:', users.length);
      users.forEach(user => {
        console.log(`User: ${user.userName}, ID: ${user.id}, Online: ${user.isOnline}`);
      });
      
      this.onlineUsers.update(() =>
        users.filter(u => u.userName !== this.authService.getCurrentUser!.userName)
      );
    });

    // FIXED: Proper typing indicator handling
    this.hubConnection.on("NotifyTypingToUser", (senderUserName: string) => {
      console.log('Typing notification received from:', senderUserName);
      
      this.onlineUsers.update((users) =>
        users.map((user) => {
          if (user.userName === senderUserName) {
            // Create new object to avoid mutation
            return { 
              ...user, 
              isTyping: true 
            };
          }
          return user;
        })
      );

      // Clear typing indicator after 2 seconds
      setTimeout(() => {
        this.onlineUsers.update((users) =>
          users.map((user) => {
            if (user.userName === senderUserName) {
              return { 
                ...user, 
                isTyping: false 
              };
            }
            return user;
          })
        );
      }, 2000);
    });
this.hubConnection.on('ReceiveMessageList', (messagesFromServer: Message[]) => {
  this.isLoading.update(() => true);

  const sortedMessages = messagesFromServer.sort(
    (a, b) => new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime()
  );

  this.chatMessages.update((existingMessages) => {
    const existingIds = new Set(existingMessages.map(m => m.id));
    const newMessages = sortedMessages.filter(m => !existingIds.has(m.id));

    if (existingMessages.length === 0) {
      return newMessages;
    }

    return [...newMessages, ...existingMessages];
  });

  this.isLoading.update(() => false);

  if (this.chatMessages().length <= sortedMessages.length) {
    setTimeout(() => this.scrollToBottomSmooth(), 100);
  }
});


    this.hubConnection.on('ReceiveMessage', (message: Message) => {
      let audio = new Audio('assets/noti.mp3');
      audio.play();
  document.title = '(1) New Message';

  this.chatMessages.update((messages) => {
    const exists = messages.some(m => m.id === message.id && m.createdDate === message.createdDate);
    if (!exists) {
      return [...messages, message];
    }
    return messages;
  });
});

  }

  stopConnection() {
    this.hubConnection?.stop();
  }
  
  status(userName: string): string {
    const currentChatuser = this.currentopenChat();
    if (!currentChatuser) {
      return 'offline';
    }
    const onlineUser = this.onlineUsers().find((user) => user.userName === userName);
    return onlineUser?.isTyping ? 'Typing...' : this.isUserOnline();
  }

  isUserOnline() {
    let onlineUser = this.onlineUsers().find(user => user.userName == this.currentopenChat()?.userName);
    return onlineUser?.isOnline ? 'online' : 'offline';
  }

  loadMessages(pageNumber: number) {
    this.isLoading.update(() => true);
    this.hubConnection
      ?.invoke('loadMessages', this.currentopenChat()?.id, pageNumber)
      .then()
      .catch()
      .finally(() => {
        this.isLoading.update(() => false);
      });
  }

sendMessage(message: string) {
  const tempId = Date.now();
  const newMessage: Message = {
    id: tempId,
    content: message,
    senderId: this.authService.getCurrentUser!.id,
    receiverId: this.currentopenChat()?.id!,
    createdDate: new Date().toISOString(),
    isRead: false
  };

  this.chatMessages.update((messages) => [...messages, { ...newMessage, pending: true }]);

  setTimeout(() => this.scrollToBottomSmooth(), 0);

  this.hubConnection?.invoke('SendMessage', {
    receiverId: this.currentopenChat()?.id,
    content: message
  }).then(() => {
    this.chatMessages.update((messages) =>
      messages.filter(m => m.id !== tempId)
    );
  }).catch((error) => {
    console.error('Error sending message:', error);
  });
}



  // FIXED: notifyTyping method with proper error handling
  notifyTyping() {
    const currentChat = this.currentopenChat();
    
    // Check if we have a valid chat and connection
    if (!currentChat?.userName) {
      console.log('No chat selected for typing notification');
      return;
    }

    if (!this.hubConnection || this.hubConnection.state !== HubConnectionState.Connected) {
      console.log('Hub connection not available for typing notification');
      return;
    }

    console.log('Sending typing notification to:', currentChat.userName);

    this.hubConnection.invoke('NotifyTyping', currentChat.userName)
      .then(() => {
        console.log('Typing notification sent successfully to:', currentChat.userName);
      })
      .catch((error) => {
        console.error('Error sending typing notification:', error);
      });
  }
  private scrollToBottomSmooth() {
  const container = document.querySelector('.chat-box');
  if (container) {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    });
  }
}

}