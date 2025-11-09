using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using API.Common;
using API.DTOs;
using API.Extentions;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace API.EndPoints
{
    public static class AccountEndPoint
    {
        public static RouteGroupBuilder MapAccountEndPoint(this WebApplication app)
        {
            var group = app.MapGroup("/api/account").WithTags("account");

            group.MapPost("/register", async (HttpContext context, UserManager<AppUser>
             userManager, [FromForm] string fullName, [FromForm] string email, [FromForm] string password, [FromForm] string userName, [FromForm] IFormFile? profileImage) =>
            {

                var userFromDb = await userManager.FindByEmailAsync(email);
                if (userFromDb != null)
                {
                    return Results.BadRequest(Response<string>.Failure("User already exists"));
                }
                if (profileImage is null)
                {
                    return Results.BadRequest(Response<string>.Failure("Profile image is required"));
                }
                var picture = await FileUpload.Upload(profileImage);
                picture = $"{context.Request.Scheme}://{context.Request.Host}/uploads/{picture}";
                var user = new AppUser
                {
                    FullName = fullName,
                    Email = email,
                    UserName = userName,
                    ProfileImage = picture

                };
                var result = await userManager.CreateAsync(user, password);
                if (!result.Succeeded)
                {
                    return Results.BadRequest(Response<string>.Failure(result.Errors.Select(e => e.Description).FirstOrDefault()));

                }
                else
                {
                    return Results.Ok(Response<string>.Success("", "User registered successfully"));

                }
            }).DisableAntiforgery();


            group.MapPost("/login", async (UserManager<AppUser> userManager, TokenService tokenService, LoginDto dto) =>
            {

                if (dto is null)
                {
                    return Results.BadRequest(Response<string>.Failure("Invalid email or password"));
                }
                var user = await userManager.FindByEmailAsync(dto.Email);
                if (user is null)
                {
                    return Results.BadRequest(Response<string>.Failure("User Not Found "));
                }

                var result = await userManager.CheckPasswordAsync(user!, dto.Password);
                if (!result)
                {
                    return Results.BadRequest(Response<string>.Failure("Invalid  password"));
                }

                var token = tokenService.GenerateToken(user.Id, user.UserName!);
                return Results.Ok(Response<string>.Success(token, "Login successful"));

            }).DisableAntiforgery();

            group.MapGet("/me", async (HttpContext context, UserManager<AppUser> userManager) =>
            {
                var userId = context.User.GetUserId();
                if (userId == null)
                {
                    return Results.Unauthorized();
                }

                var currentLoggedInUser = await userManager.FindByIdAsync(userId.ToString());

                if (currentLoggedInUser == null)
                {
                    return Results.NotFound(Response<string>.Failure("User not found"));
                }

                return Results.Ok(Response<AppUser>.Success(currentLoggedInUser, "User fetched successfully"));
            }).RequireAuthorization();

            group.MapGet("/test-token", (TokenService tokenService) =>
{
  var testToken = tokenService.GenerateToken("test-id-123", "testuser");

    // Decode the token to verify it's valid
  var handler = new JwtSecurityTokenHandler();
  var jsonToken = handler.ReadToken(testToken) as JwtSecurityToken;

  return Results.Ok(new
  {
      Token = testToken,
      Claims = jsonToken?.Claims.Select(c => new { c.Type, c.Value }),
      ValidFrom = jsonToken?.ValidFrom,
      ValidTo = jsonToken?.ValidTo
  });
});

    group.MapGet("/validate-token-test", (HttpContext context) =>
{
    var authHeader = context.Request.Headers["Authorization"].ToString();
    
    if (string.IsNullOrEmpty(authHeader) || !authHeader.StartsWith("Bearer "))
    {
        return Results.BadRequest("Invalid authorization header");
    }
    
    var token = authHeader.Substring(7);
    
    try
    {
        var handler = new JwtSecurityTokenHandler();
        var key = Encoding.UTF8.GetBytes(context.RequestServices
            .GetRequiredService<IConfiguration>()["JWTSetting:SecurityKey"]!);
        
        var validationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(key)
        };
        
        var principal = handler.ValidateToken(token, validationParameters, out var validatedToken);
        
        return Results.Ok(new
        {
            Success = true,
            Claims = principal.Claims.Select(c => new { c.Type, c.Value })
        });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new
        {
            Success = false,
            Error = ex.Message,
            Type = ex.GetType().Name
        });
    }
});
            return group;
        }
    }
}