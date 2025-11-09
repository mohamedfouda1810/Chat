using System;

namespace API.Services;

public class FileUpload
{
    public static async Task<string> Upload(IFormFile file)
    {
        var folderPath=Path.Combine(Directory.GetCurrentDirectory(),"wwwroot","uploads");
        if (!Directory.Exists(folderPath))
        {
            Directory.CreateDirectory(folderPath);
        }     
     var FileName=Guid.NewGuid().ToString()+Path.GetExtension(file.FileName);   
        var filePath = Path.Combine(folderPath, FileName);
        await using var stream = new FileStream(filePath, FileMode.Create);
        await file.CopyToAsync(stream);
        return  FileName;  
    
    }

}
