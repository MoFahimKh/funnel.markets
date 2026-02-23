import TelegramBot from 'node-telegram-bot-api';

const token = '7766567622:AAFpIqxfoGEBSfQGbxIgggnER3qTrE1nhdw';

if (!token) {
  throw new Error('TELEGRAM_BOT_TOKEN is not defined in environment variables');
}

const bot = new TelegramBot(token, {
  polling: false,
});

// A helper function to create a standard response
const jsonResponse = (status: number, data: any, headers?: HeadersInit) => {
  return new Response(JSON.stringify(data), { status, headers });
};

// Log every incoming request's details
const logRequest = async (request: Request) => {
  let body = 'No body';
  try {
    const clonedRequest = request.clone();
    const textBody = await clonedRequest.text();
    body = textBody || 'Empty body';
  } catch (e) {
    body = 'Could not read body';
  }

  console.log({
    message: 'Incoming Request Details',
    method: request.method,
    url: request.url,
    headers: Object.fromEntries(request.headers.entries()),
    body: body,
  });
};

/**
 * Handles GET requests to this endpoint for validation.
 */
export async function GET(request: Request): Promise<Response> {
  await logRequest(request);
  console.log('Responding to GET request for webhook validation.');
  return jsonResponse(200, {
    message: 'GET request successful. API endpoint is active.',
  });
}

/**
 * Handles POST requests from Telegram's webhook.
 */
export async function POST(request: Request): Promise<Response> {
  await logRequest(request);

  try {
    const body = await request.json();
    console.log('Successfully parsed incoming Telegram payload.');

    if (body.message?.text) {
      const { message } = body;
      const chatId = message.chat.id;

      // --- MODIFIED LOGIC ---
      // We now check if the message starts with /start and immediately send the login button.
      if (message.text.startsWith('/start')) {
        console.log(
          `Command /start received. Sending login button to chatId: ${chatId}`,
        );
        await bot.sendMessage(chatId, 'Log in to Acc8x', {
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '🔐 Login',
                  login_url: {
                    url: 'https://funnel.markets/discover/trending/',
                    request_write_access: true,
                  },
                },
              ],
            ],
          },
        });
      }
      // The old if/else block that checked for a 'login' payload has been removed.
    } else {
      console.log("Received a POST request, but it's not a message with text.");
    }

    // Always acknowledge receipt to Telegram
    return jsonResponse(200, { ok: true });
  } catch (error: any) {
    console.error('!!! Critical Error in POST handler !!!');
    console.error(
      'Error parsing JSON or processing webhook:',
      error.toString(),
    );
    console.error('Stack:', error.stack);

    return jsonResponse(200, { ok: true, error: 'Internal processing error' });
  }
}
