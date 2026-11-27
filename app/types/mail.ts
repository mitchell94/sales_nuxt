export type MailDelivery =
  | { status: 'sent'; messageId: string | null }
  | { status: 'skipped'; reason: 'recipient_missing' | 'smtp_not_configured' }
  | { status: 'failed'; reason: string }

export type ActivationLinkResponse = {
  success: boolean
  activationUrl: string
  activationExpiresAt: string
  emailDelivery?: MailDelivery
}

export const activationDeliveryMessage = (
  emailDelivery: MailDelivery | undefined,
  copied: boolean,
  subject: string,
) => {
  if (emailDelivery?.status === 'sent') {
    return copied
      ? `${subject}, enlace enviado por correo y copiado`
      : `${subject} y enlace enviado por correo`
  }

  return copied
    ? `${subject} y enlace copiado; correo no enviado`
    : `${subject}; correo no enviado`
}
