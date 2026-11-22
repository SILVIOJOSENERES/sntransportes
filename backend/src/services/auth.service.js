import { prisma } from "../config/prisma.js";
import { issueSession } from "../middleware/auth.middleware.js";
import { verifyDjangoPassword } from "./django-password.js";

export async function authenticateDjangoUser(username, password) {
  const rows = await prisma.$queryRaw`
    SELECT id, username, password, first_name, last_name, email, is_staff, is_superuser, is_active
    FROM auth_user
    WHERE username = ${username}
    LIMIT 1
  `;
  const user = rows[0];
  if (!user || !user.is_active) return null;
  const valid = await verifyDjangoPassword(password, user.password);
  if (!valid) return null;

  const publicUser = {
    id: String(user.id),
    username: user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    isStaff: user.is_staff,
    isSuperuser: user.is_superuser,
  };
  return { user: publicUser, token: issueSession(publicUser) };
}
