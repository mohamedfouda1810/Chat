export interface User {
    id: string;
    email: string;
    userName: string;
    fullName: string;
    profilePicture: string;
    profileImage: string;
    photoUrl: string;   
    isOnline: boolean;  
    connectionId: string;   
    lastMessage: string;
    unreadCount: number;
    isTyping: boolean;  
}