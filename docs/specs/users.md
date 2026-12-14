# Sign-in and users

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Signing in and out

- **Sign-in:** People sign in with an email and password through Supabase Auth. There is no sign-up page; people are added in Supabase's dashboard. There is no password reset and no sign-in with Google or magic links.
- **Signed out:** Every page shows the sign-in screen, whatever its address. After signing in, the person sees the page they asked for.
- **Sign-in screen:** It asks for an email and a password. A wrong email or password shows "Wrong email or password." without saying which one was wrong. If Supabase can't be reached, it says so and asks the person to try again.
- **Staying signed in:** A person stays signed in across reloads until they sign out or their session ends. When the session ends, the app shows the sign-in screen.
- **Sign out:** Signing out ends the session and shows the sign-in screen.

## Checking who is signed in

- The browser holds only Supabase's publishable key, never a secret key.
- The backend checks the Supabase token on every API request and refuses any request without a valid one. It checks the token's signature against the Supabase project's public signing keys, so it needs no secret.
- The backend takes the person from the token, never from the request's body, parameters, or other headers.
- The pages and their files load without sign-in, so the sign-in screen can show. Every API route needs sign-in.

## People's names

- A person is shown by the display name in their Supabase user metadata, or by their email when no name is set.
- Their initials come from the same name: the first letters of its first and last words, in capitals, such as SL for Sam Lee, or one letter for a one-word name. With no name set, the initial is the first letter of the email, in capitals.
- A record stores who the person is, not a copy of their name. A name changed in Supabase shows on that person's records once they next use Accountable, and the records of someone removed from Supabase keep the last name Accountable saw.
- Records from the sample data show Sample data as who added them.

## User menu

- The top bar ends with a round button that shows the signed-in person's initials. It opens a menu with their name and email, the theme choice (Light, Dark, or System), and Sign out.
- The menu works with the mouse and the keyboard, and Escape or a click outside closes it.

## Related

- [Design and theme](design.md): what the theme choice does, and how the sign-in screen and the menu look.
- [Platform](platform.md): the Supabase settings, and the local test mode with its made-up user.
