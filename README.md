# 💬 Real-Time Chat Application

![.NET](https://img.shields.io/badge/.NET-8.0-purple)
![SignalR](https://img.shields.io/badge/SignalR-RealTime-blue)
![React](https://img.shields.io/badge/Frontend-React%20%2F%20Angular-61DAFB)
![License](https://img.shields.io/badge/license-MIT-green)

A high-performance real-time messaging platform built with **ASP.NET Core** and **SignalR**. This application supports instant messaging, group chats, and live status updates, demonstrating scalable WebSocket architecture.

---

## ✨ Key Features

* **⚡ Real-Time Messaging:** Instant delivery of messages using **WebSockets** (SignalR).
* **👥 Group Chats:** Create channels/rooms for multiple users to collaborate.
* **🔒 Private Messaging:** Secure 1-on-1 conversations between users.
* **🟢 Online Presence:** Real-time online/offline status indicators.
* **⌨️ Typing Indicators:** See when other users are typing a message.
* **📜 Chat History:** Persistent storage of conversation history using SQL Server.
* **🔔 Push Notifications:** Instant alerts for new messages.

---

## 🛠️ Technology Stack

### **Backend**
* **Framework:** ASP.NET Core Web API (.NET 8)
* **Real-Time Engine:** **Azure SignalR Service** / Native SignalR
* **Database:** SQL Server (Entity Framework Core)
* **Authentication:** JWT (JSON Web Tokens)
* **Architecture:** Clean Architecture

### **Frontend**
* **Framework:** React / Angular *(👉 Choose your framework)*
* **State Management:** Redux / NgRx
* **Styling:** Tailwind CSS / Bootstrap
* **Client Lib:** `@microsoft/signalr`

---

## 📂 Architecture

The project implements a **Hub-based architecture** for managing connections:

```text
├── Chat.API/             # REST Endpoints & WebSocket Entry
└── Chat.Client/          # Frontend Application
