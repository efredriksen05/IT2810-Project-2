import type { User } from "../types/User";

export default function ProfilePage() {
  const storedUser = sessionStorage.getItem("user");

  const user: User | null = storedUser ? JSON.parse(storedUser) : null;

  return (
    <div className="profile">
      <div className="cover bg-amber-300 h-50 w-full"></div>

      <h1>{user ? user.username : "Not logged in"}</h1>
    </div>
  );
}
