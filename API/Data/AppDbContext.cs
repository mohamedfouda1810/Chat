using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography.X509Certificates;
using System.Threading.Tasks;
using API.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace API.Data;

 
    public class AppDbContext : IdentityDbContext<AppUser>

    {
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {



    }
          public   DbSet<Message> Messages { get; set; }
        
        
    }
 