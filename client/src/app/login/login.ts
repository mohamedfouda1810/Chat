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
  selector: 'app-login',
   imports: [MatFormFieldModule, FormsModule, MatInputModule, MatButtonModule, CommonModule, MatIconModule, RouterLink, Button],

  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
   email!: string;
  password!: string;
  authService = inject(AuthService);
  toast = inject(MatSnackBar);
  hide = signal(false);
  router = inject(Router);  

 login() {
  const loginData = {
    email: this.email,
    password: this.password
  };
   this.authService.isLoading.set(true);
  this.authService.login(loginData).subscribe({
    next: () => {
      this.authService.me().subscribe();  
      this.toast.open('Login successful!', 'Close', {
        duration:500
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
    this.hide.update((current) => !current);

  }



}
