const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys")

const qrcode = require("qrcode-terminal")
const axios = require("axios")
const ytdl = require("ytdl-core")

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("session")
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: state
  })

  sock.ev.on("creds.update", saveCreds)

  // ✅ QR & koneksi
  sock.ev.on("connection.update", (update) => {
    const { qr, connection } = update

    if (qr) {
      console.log("Scan QR ini:")
      qrcode.generate(qr, { small: true })
    }

    if (connection === "open") {
      console.log("✅ Bot berhasil connect")
    }
  })

  // ✅ FITUR BOT (dipisah!)
  sock.ev.on("messages.upsert", async (msg) => {
    const m = msg.messages[0]
    if (!m.message) return

    const from = m.key.remoteJid
    const text = m.message.conversation || ""

    // MENU
    if (text === "!menu") {
      await sock.sendMessage(from, {
        text: `
╭── BOT MENU
├ !menu
├ !ai halo
├ !yt link
╰──────────
`
      })
    }

    // AI
    if (text.startsWith("!ai")) {
      let q = text.replace("!ai ", "")
      if (!q) return sock.sendMessage(from, { text: "Tulis pertanyaan!" })

      try {
        let res = await axios.get(`https://api.affiliateplus.xyz/api/chatbot?message=${q}`)
        await sock.sendMessage(from, { text: res.data.message })
      } catch {
        await sock.sendMessage(from, { text: "AI error!" })
      }
    }

    // YT
    if (text.startsWith("!yt")) {
      let url = text.split(" ")[1]
      if (!url) return sock.sendMessage(from, { text: "Masukkan link!" })

      try {
        await sock.sendMessage(from, { text: "Downloading..." })

        const stream = ytdl(url, { filter: "audioonly" })

        await sock.sendMessage(from, {
          audio: stream,
          mimetype: "audio/mp4"
        })
      } catch {
        await sock.sendMessage(from, { text: "Gagal download!" })
      }
    }

    // AUTO REPLY
    if (text === "halo") {
      await sock.sendMessage(from, { text: "Halo juga 👋" })
    }
  })
}

startBot()
