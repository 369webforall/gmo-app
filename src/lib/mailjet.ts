type MailjetEmail = {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function sendMailjetEmail({
  to,
  subject,
  html,
  text,
  replyTo
}: MailjetEmail): Promise<void> {
  const apiKey = process.env.MAILJET_API_KEY;
  const secretKey = process.env.MAILJET_SECRET_KEY;
  const senderEmail = process.env.MAILJET_SENDER_EMAIL;
  const senderName = process.env.EMAIL_SENDER_NAME;

  if (!apiKey || !secretKey || !senderEmail || !senderName) {
    throw new Error(
      'Mailjet is not configured. Set MAILJET_API_KEY, MAILJET_SECRET_KEY, MAILJET_SENDER_EMAIL, and EMAIL_SENDER_NAME.'
    );
  }

  if (!html && !text) {
    throw new Error('A Mailjet email must include HTML or plain-text content.');
  }

  const message = {
    From: { Email: senderEmail, Name: senderName },
    To: [{ Email: to }],
    Subject: subject,
    ...(html ? { HTMLPart: html } : {}),
    ...(text ? { TextPart: text } : {}),
    ...(replyTo ? { ReplyTo: { Email: replyTo } } : {})
  };
  const response = await fetch('https://api.mailjet.com/v3.1/send', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString('base64')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ Messages: [message] })
  });

  const responseText = await response.text();
  let responseBody: unknown;
  try {
    responseBody = JSON.parse(responseText);
  } catch {
    console.error('Mailjet returned an invalid response.', {
      statusCode: response.status
    });
    throw new Error(`Mailjet returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    console.error('Mailjet rejected an email request.', {
      statusCode: response.status
    });
    throw new Error(`Mailjet rejected the email request (${response.status}).`);
  }

  const messages =
    isRecord(responseBody) && Array.isArray(responseBody.Messages)
      ? responseBody.Messages
      : null;
  const messageResult = messages?.[0];

  if (!isRecord(messageResult) || messageResult.Status !== 'success') {
    const errors =
      isRecord(messageResult) && Array.isArray(messageResult.Errors)
        ? messageResult.Errors.flatMap((error) =>
            isRecord(error) && typeof error.ErrorMessage === 'string'
              ? [error.ErrorMessage]
              : []
          )
        : [];
    console.error('Mailjet did not accept the email.', { errors });
    throw new Error('Mailjet did not accept the email.');
  }
}
