using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Extentions;
public static class ClaimsPrincipleExtentions
{
    public static string? GetUserName(this ClaimsPrincipal user)
    {
        return user.FindFirstValue(ClaimTypes.Name) ?? 
               user.FindFirstValue(JwtRegisteredClaimNames.UniqueName) ??
               throw new Exception("Can't get userName");
    }   
    
    public static string GetUserId(this ClaimsPrincipal user)
    {
        var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier) ?? 
                          user.FindFirstValue(JwtRegisteredClaimNames.Sub);
        
        if (string.IsNullOrEmpty(userIdClaim))
        {
            throw new UnauthorizedAccessException("User ID claim not found");
        }
        
        // Debug output to verify
        Console.WriteLine($"DEBUG: GetUserId returning: {userIdClaim}");
        return userIdClaim;
    } 
}