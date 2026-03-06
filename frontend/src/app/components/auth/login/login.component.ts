import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../services/auth.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div>
      <h2>Login</h2>
      <input [(ngModel)]="email" placeholder="Email">
      <input [(ngModel)]="password" type="password" placeholder="Password">
      <button (click)="submit()">Login</button>
    </div>
  `
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';

  submit() {
    this.auth.login(this.email, this.password).subscribe(res => {
      this.auth.setSession(res);
      this.router.navigate(['/']);
    });
  }
}