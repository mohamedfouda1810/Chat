import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../services/auth-service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common'; 
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiResponse } from '../models/api-response';
import { Router, RouterLink } from '@angular/router';
import { Button } from "../components/button/button";

@Component({
  selector: 'app-register',
  imports: [MatFormFieldModule, FormsModule, MatInputModule, MatButtonModule, CommonModule, MatIconModule, RouterLink, Button],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  email!: string;
  password!: string;
  userName!: string;
  fullName!: string;
  profilePicture: string = 'profile.png'
  profileImage: File | null = null;
  

  authService = inject(AuthService);
  toast = inject(MatSnackBar);
  hide = signal(false);
  router = inject(Router);  

  register() { 
    this.authService.isLoading.set(true);
    let formData = new FormData();
    formData.append('email', this.email);
    formData.append('password', this.password);
    formData.append('fullName', this.fullName);
    formData.append('profileImage', this.profileImage!);
    formData.append('userName', this.userName);


    this.authService.register(formData).subscribe({
      next: () => {
        this.toast.open('Registration successful!', 'Close', {
          duration: 500
        });
    this.authService.isLoading.set(false);

      },
      error: (error: HttpErrorResponse) => {
        let err = error.error as ApiResponse<string>;  
        
        this.toast.open(err.error, 'Close');
    this.authService.isLoading.set(false);

      },
      complete: () => {
        this.router.navigate(['/']);
    this.authService.isLoading.set(false);

      } 
    }); 
  }

  togglePassword() {
    this.hide.set(!this.hide());
  }
   onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.profileImage = file;

      const reader = new FileReader();
      reader.onload = (e) => {
        this.profilePicture = e.target!.result as string;
      };
      reader.readAsDataURL(file);
    }
  }
}
