using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text; // Solves the 'Encoding' error
using Microsoft.Extensions.Configuration; // Needed for IConfiguration
using Microsoft.IdentityModel.Tokens; // Solves errors for SymmetricSecurityKey, SigningCredentials, and SecurityAlgorithms

namespace API.Services
{
    public class TokenService
    {
        // This field holds your application's configuration (like the JWT key).
        private readonly IConfiguration _config;

        // This constructor was missing. It allows the TokenService to receive the configuration.
        public TokenService(IConfiguration configuration)
        {
            _config = configuration;
        }

        public string GenerateToken(string userId, string userName)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Name, userName),
                new Claim(JwtRegisteredClaimNames.Sub, userId),
                new Claim(JwtRegisteredClaimNames.UniqueName, userName),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["JWTSetting:SecurityKey"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                claims: claims,
                expires: DateTime.UtcNow.AddDays(30),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}