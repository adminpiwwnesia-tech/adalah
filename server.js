const express = require("express");
const https = require("https");

const app = express();
const PORT = process.env.PORT || 3000;
const API_BASE_URL = "https://adenpedia.my.id/adencs/info.php";

app.use(express.static("public"));

function fetchFreeFireData(uid) {
  return new Promise((resolve, reject) => {
    const apiUrl = `${API_BASE_URL}?uid=${encodeURIComponent(uid)}`;

    const request = https.get(apiUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json"
      }
    }, response => {
      let data = "";

      response.on("data", chunk => data += chunk);

      response.on("end", () => {
        if (response.statusCode !== 200) {
          return reject(new Error(`API HTTP ${response.statusCode}`));
        }

        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error("API tidak mengembalikan JSON yang valid"));
        }
      });
    });

    request.setTimeout(30000, () => {
      request.destroy();
      reject(new Error("Request API timeout"));
    });

    request.on("error", reject);
  });
}

app.get("/api/freefire", async (req, res) => {
  const uid = String(req.query.uid || "").trim();

  if (!/^\d+$/.test(uid)) {
    return res.status(400).json({
      success: false,
      error: "UID harus berupa angka"
    });
  }

  try {
    const data = await fetchFreeFireData(uid);

    if (!data || !data.basicInfo) {
      return res.status(404).json({
        success: false,
        error: "Data akun tidak ditemukan atau format API berubah"
      });
    }

    const b = data.basicInfo;
    const clan = data.clanBasicInfo || null;
    const pet = data.petInfo || null;
    const social = data.socialInfo || null;

    res.json({
      success: true,
      account: {
        id: b.accountId ?? uid,
        nickname: b.nickname ?? "-",
        region: b.region ?? "-",
        level: b.level ?? 0,
        exp: b.exp ?? 0,
        likes: b.liked ?? 0,
        badges: b.badgeCnt ?? 0,
        primeLevel: b.primeInfo?.primeLevel ?? 0,
        title: b.title ?? "-"
      },
      ranks: {
        battleRoyale: {
          rank: b.rank ?? "-",
          points: b.rankingPoints ?? 0,
          maxRank: b.maxRank ?? "-"
        },
        clashSquad: {
          rank: b.csRank ?? "-",
          points: b.csRankingPoints ?? 0,
          maxRank: b.csMaxRank ?? "-"
        }
      },
      clan: clan ? {
        id: clan.clanId ?? "-",
        name: clan.clanName ?? "-",
        level: clan.clanLevel ?? 0,
        members: clan.memberNum ?? 0,
        capacity: clan.capacity ?? 0
      } : null,
      captain: data.captainBasicInfo ? {
        nickname: data.captainBasicInfo.nickname ?? "-",
        level: data.captainBasicInfo.level ?? 0
      } : null,
      pet: pet ? {
        id: pet.id ?? "-",
        level: pet.level ?? 0,
        exp: pet.exp ?? 0,
        skinId: pet.skinId ?? "-"
      } : null,
      social: social ? {
        language: social.language ?? "-",
        signature: social.signature ?? "",
        rankShow: social.rankShow ?? 0
      } : null,
      creditScore: data.creditScoreInfo?.creditScore ?? 0,
      diamondCost: data.diamondCostRes?.diamondCost ?? 0
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || "Gagal mengambil data"
    });
  }
});

app.listen(PORT, () => {
  console.log(`Free Fire Web berjalan di http://localhost:${PORT}`);
});
