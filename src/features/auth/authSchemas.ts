import { z } from 'zod'

export const EmailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email('Email non valida'))

// 72: limite di bcrypt (usato da Supabase Auth), oltre verrebbe troncata in silenzio
export const PasswordSchema = z
  .string()
  .min(8, 'Almeno 8 caratteri')
  .max(72, 'Massimo 72 caratteri')
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Usa almeno una lettera e un numero')

export const SignInSchema = z.object({ email: EmailSchema, password: z.string().min(1, 'Inserisci la password').max(72) })
export const SignUpSchema = z.object({ email: EmailSchema, password: PasswordSchema })

/** Messaggi generici: non riveliamo se un'email è registrata (anti user-enumeration). */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'invalid_credentials':
      return 'Email o password non corretti.'
    case 'email_not_confirmed':
      return "Conferma prima l'indirizzo email: controlla la posta."
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Troppi tentativi. Riprova tra qualche minuto.'
    case 'weak_password':
      return 'Password troppo debole: scegline una più lunga.'
    case 'same_password':
      return 'La nuova password deve essere diversa da quella attuale.'
    case 'signup_disabled':
      return 'Le registrazioni sono momentaneamente chiuse.'
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Email non valida.'
    case 'email_address_not_authorized':
      return 'Al momento non possiamo inviare email a questo indirizzo. Riprova più tardi.'
    case 'network':
      return 'Connessione assente o instabile. Riprova.'
    default:
      return 'Qualcosa è andato storto. Riprova.'
  }
}
