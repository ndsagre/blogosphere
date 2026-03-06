import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Home Feed</h2>
    <div *ngFor="let post of posts()">
      <h3>{{ post.title }}</h3>
      <p>{{ post.excerpt }}</p>
    </div>
  `
})
export class HomeComponent implements OnInit {
  private http = inject(HttpClient);

  posts = signal<any[]>([]);

  ngOnInit() {
    this.http.get<any>(`${environment.apiUrl}/posts`)
      .subscribe(res => this.posts.set(res.posts));
  }
}