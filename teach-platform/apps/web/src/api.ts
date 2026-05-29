import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:3000/api', // Assuming NestJS runs on 3000 and has global prefix /api
});
