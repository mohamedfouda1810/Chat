using System;
using System.Collections.Concurrent;
using System.Globalization;
using API.Data;
using API.DTOs;
using API.Extentions;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace API.Hubs;

[Authorize]
public class ChatHub(UserManager<AppUser> userManager, AppDbContext context) : Hub
{
    public static readonly ConcurrentDictionary<string, OnlineUserDto> OnlineUsers = new();

    public override async Task OnConnectedAsync()
    {
        var httpContext = Context.GetHttpContext();
        var ReceiverId = httpContext?.Request.Query["SenderId"].ToString();
        var userName = Context.User!.Identity!.Name;
        var currentUser = await userManager.FindByNameAsync(userName);
        var connectionId = Context.ConnectionId;

        if (OnlineUsers.ContainsKey(userName))
        {
            OnlineUsers[userName].ConnectionId = connectionId;
        }
        else
        {
            var user = new OnlineUserDto
            {
                ConnectionId = connectionId,
                UserName = userName,
                ProfilePicture = currentUser!.ProfileImage,
                FullName = currentUser!.FullName,

            };
            OnlineUsers.TryAdd(userName, user);

            await Clients.AllExcept((connectionId)).SendAsync("Notify", currentUser);
        }


        await Clients.All.SendAsync("OnlineUsers", await getAllUsers());




    }
    public async Task LoadMessages(string receiverId, int pageNumber = 1)
    {
        try
        {
            int pageSize = 10;
            var currentUserId = Context.User.GetUserId();



            var messages = await context.Messages
                .Where(x =>
                    (x.ReceiverId == currentUserId && x.SenderId == receiverId) ||
                    (x.ReceiverId == receiverId && x.SenderId == currentUserId))
                .OrderByDescending(m => m.CreatedDate) // Only order once - newest first
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(m => new MessageResponseDto
                {
                    Id = m.Id,
                    SenderId = m.SenderId,
                    ReceiverId = m.ReceiverId,
                    Content = m.Content,
                    CreatedDate = m.CreatedDate
                })
                .ToListAsync();

            Console.WriteLine($"Returning {messages.Count} messages");
            foreach (var message in messages)
            {

                var msg = await context.Messages.FirstOrDefaultAsync(x => x.Id == message.Id);
                if (msg != null && msg.ReceiverId == currentUserId)
                {
                    msg.IsRead = true;
                    await context.SaveChangesAsync();
                }
            }
            await Task.Delay(1000);
           

            await Clients.Caller.SendAsync("ReceiveMessageList", messages);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"ERROR in LoadMessages: {ex.Message}");
            Console.WriteLine($"Stack: {ex.StackTrace}");
            await Clients.Caller.SendAsync("ReceiveMessageList", new List<MessageResponseDto>());
        }
    }
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userName = Context.User?.Identity?.Name;
        OnlineUsers.TryRemove(userName!, out _);
        await Clients.All.SendAsync("OnlineUsers", await getAllUsers());

        await base.OnDisconnectedAsync(exception);
    }


    private async Task<IEnumerable<OnlineUserDto>> getAllUsers()
    {
        var username = Context.User!.GetUserName();
        var currentUserId = Context.User.GetUserId(); // Get the user ID, not username

        var onlineUSerset = new HashSet<string>(OnlineUsers.Keys);
        var users = await userManager.Users.Select(u => new OnlineUserDto
        {
            Id = u.Id,
            UserName = u.UserName,
            FullName = u.FullName,
            ProfilePicture = u.ProfileImage,
            IsOnline = onlineUSerset.Contains(u.UserName!),
            // FIX: Use currentUserId instead of username
            UnreadCount = context.Messages.Count(x => x.ReceiverId == currentUserId && x.SenderId == u.Id && !x.IsRead)
        }).OrderByDescending(u => u.IsOnline).ToListAsync();

        return users;
    }
    // Temporary test method in your ChatHub
    public async Task TestMessages()
    {
        var username = Context.User!.Identity!.Name;
        var currentUser = await userManager.FindByNameAsync(username!);

        Console.WriteLine($"DEBUG: Testing messages for user: {currentUser?.Id}");

        // Test 1: Count all messages
        var allMessagesCount = await context.Messages.CountAsync();
        Console.WriteLine($"DEBUG: Total messages in database: {allMessagesCount}");

        // Test 2: Count messages for current user
        var userMessagesCount = await context.Messages
            .Where(m => m.SenderId == currentUser.Id || m.ReceiverId == currentUser.Id)
            .CountAsync();
        Console.WriteLine($"DEBUG: Messages involving current user: {userMessagesCount}");

        // Test 3: Get specific message
        var specificMessage = await context.Messages
            .FirstOrDefaultAsync(m => m.SenderId == "640fdd84-dcde-4aba-a1cf-c220ab38e895"
                                   && m.ReceiverId == "5cf21d42-c1e9-406f-a611-dc08123cda3e");
        Console.WriteLine($"DEBUG: Specific message found: {specificMessage != null}");

        await Clients.Caller.SendAsync("TestResults", new
        {
            AllMessages = allMessagesCount,
            UserMessages = userMessagesCount,
            SpecificMessage = specificMessage != null
        });
    }
    public async Task SendMessage(MessageRequestDto message)
    {
        try
        {
            var senderName = Context.User!.Identity!.Name;
            var receiverId = message.ReceiverId;

            Console.WriteLine($"=== SEND MESSAGE DEBUG ===");
            Console.WriteLine($"Sender: {senderName}, ReceiverId: {receiverId}, Content: {message.Content}");

            // Get sender and receiver
            var sender = await userManager.FindByNameAsync(senderName!);
            var receiver = await userManager.FindByIdAsync(receiverId!);

            if (sender == null || receiver == null)
            {
                Console.WriteLine("DEBUG: Sender or receiver not found");
                return;
            }

            // Create and save the message
            var newMsg = new Message
            {
                SenderId = sender.Id,
                ReceiverId = receiver.Id,
                Content = message.Content,
                CreatedDate = DateTime.UtcNow,
                IsRead = false
            };

            context.Messages.Add(newMsg);
            await context.SaveChangesAsync();

            Console.WriteLine($"DEBUG: Message saved with ID: {newMsg.Id}");

            // Create response DTO
            var responseDto = new MessageResponseDto
            {
                Id = newMsg.Id,
                SenderId = newMsg.SenderId,
                ReceiverId = newMsg.ReceiverId,
                Content = newMsg.Content,
                CreatedDate = newMsg.CreatedDate
            };

            // Send to both sender and receiver
            await Clients.Caller.SendAsync("ReceiveMessage", responseDto);
            await Clients.User(receiverId!).SendAsync("ReceiveMessage", responseDto);

            Console.WriteLine($"DEBUG: Message sent to both users");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"ERROR in SendMessage: {ex.Message}");
            Console.WriteLine($"Stack: {ex.StackTrace}");
        }
    }

public async Task NotifyTyping(string recipientUserName)
    {
        var senderUserName = Context.User!.Identity!.Name;
        if (senderUserName is null)
        {
            return;

        }

        var connectionId = OnlineUsers.Values.FirstOrDefault(x => x.UserName == recipientUserName)?.ConnectionId;
        if (connectionId!=null)
        {
            await Clients.Client(connectionId).SendAsync("NotifyTypingToUser", senderUserName);
            
            
        }
    }
}
