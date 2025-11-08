// bot.js - Telegram control bot (complete)
const TelegramBot = require('node-telegram-bot-api');
const { exec } = require('child_process');

// ======= إعدادات (غيّر هنا إذا احتجت) =======
const BOT_TOKEN = '7813302624:AAFPSHI1NbKip6_is6WAW5YQnGHXBkEUp6E';
const ADMIN_ID = 6371768226;      // ID تبعك
const PASSWORD = '5140';          // كلمة السر للزوار
// ============================================

const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const authorized = new Set([ADMIN_ID]); // الأدمن دائمًا مصرح

// حد أقصى لطول المخرجات المرسلة في رسالة واحدة
const MAX_CHARS = 3500;

console.log('✅ البوت شغّال (polling)');

// عند استقبال أي رسالة
bot.on('message', async (msg) => {
  try {
    const chatId = msg.chat.id;
    const text = (msg.text || '').trim();

    // 1) إذا المرسل هو الأدمن (صلاحية كاملة)
    if (chatId === ADMIN_ID) {
      return handleAuthorizedMessage(chatId, text, msg, true);
    }

    // 2) إذا المستخدم مصرح له مسبقاً (في الذاكرة)
    if (authorized.has(chatId)) {
      return handleAuthorizedMessage(chatId, text, msg, false);
    }

    // 3) لو كتب كلمة السر الصحيحة
    if (text === PASSWORD) {
      authorized.add(chatId);
      await bot.sendMessage(chatId, '✅ تم قبولك لأنك عبد الودود من قبل i0lam2');
      await bot.sendMessage(ADMIN_ID, `📩 تم قبول مستخدم جديد:\nID: ${chatId}\nاسم: ${getSenderName(msg)}`);
      return;
    }

    // 4) غير مصرح - نطلب كلمة السر
    await bot.sendMessage(chatId, '🔒 اكتب كلمة السر للوصول إلى البوت:');
  } catch (err) {
    console.error('on message error:', err);
  }
});

// دالة لمعالجة أوامر المستخدم المصرح
async function handleAuthorizedMessage(chatId, text, msg, isAdmin) {
  if (text === '/start') {
    return bot.sendMessage(chatId, '👋 أهلاً! استخدم /help لمعرفة الأوامر.');
  }

  if (text === '/help') {
    const helpText = [
      '🧩 الأوامر المتاحة:',
      '/start - بدء المحادثة',
      '/help - عرض الأوامر',
      '/whoami - معلومات عنك',
      '/run <command> - تنفيذ أمر على السيرفر',
      '/logout - إلغاء صلاحيتك'
    ].join('\n');
    return bot.sendMessage(chatId, helpText);
  }

  if (text === '/whoami') {
    return bot.sendMessage(chatId, `أنت: ${getSenderName(msg)}\nID: ${chatId}`);
  }

  if (text === '/logout') {
    if (authorized.has(chatId)) {
      authorized.delete(chatId);
      return bot.sendMessage(chatId, '🔒 تم إلغاء صلاحيتك. اكتب كلمة السر للعودة.');
    } else {
      return bot.sendMessage(chatId, '❗ أنت غير مصرح أصلاً.');
    }
  }

  // تنفيذ أمر
  if (text.startsWith('/run')) {
    const command = text.replace('/run', '').trim();
    if (!command) return bot.sendMessage(chatId, '❗ اكتب الأمر بعد /run');

    await bot.sendMessage(chatId, `⏳ جاري تنفيذ:\n\`${command}\``, { parse_mode: 'Markdown' });

    exec(command, { maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) return bot.sendMessage(chatId, `❌ خطأ:\n${truncate(error.message, MAX_CHARS)}`);
      if (stderr.trim()) bot.sendMessage(chatId, `⚠️ stderr:\n${truncate(stderr, MAX_CHARS)}`);
      if (stdout.trim()) bot.sendMessage(chatId, `✅ stdout:\n${truncate(stdout, MAX_CHARS)}`);
      else bot.sendMessage(chatId, '✅ انتهى التنفيذ.');
    });
    return;
  }

  return bot.sendMessage(chatId, '🤖 تم استلام رسالتك.');
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n) + '\n... (مقتطف)' : s;
}

function getSenderName(msg) {
  const f = msg.from;
  if (f.username) return `@${f.username}`;
  const parts = [f.first_name, f.last_name].filter(Boolean);
  return parts.join(' ') || `ID:${f.id}`;
}