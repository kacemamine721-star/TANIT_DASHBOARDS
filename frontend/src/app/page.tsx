import { redirect } from 'next/navigation';

export default function Home() {
  // During demo, default to dashboard. 
  // In production, this would be a login/role selection screen.
  redirect('/dashboard');
}
