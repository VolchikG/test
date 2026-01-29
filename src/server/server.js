const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const rootDir = path.join(__dirname, '..', '..');
app.use(express.static(path.join(rootDir, 'public')));
app.use('/src/client', express.static(path.join(rootDir, 'src', 'client')));

const XPCalculator = require('./xpgive.js');
const xpCalculator = new XPCalculator();

const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000;

const ZLO_API_CONFIG = {
    baseUrl: 'https://zloemu.net',
    endpoints: {
        userStats: '/user/bf3stats'
    },
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
    }
};

function getFromCache(playerName) {
    const cached = cache.get(playerName);
    if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
        console.log(`Кеш: ${playerName}`);
        return cached.data;
    }
    return null;
}

function saveToCache(playerName, data) {
    cache.set(playerName, { timestamp: Date.now(), data: data });
}

function parseStatText(text) {
    if (!text) return 0;
    const num = parseInt(text.replace(/[^\d]/g, '')) || 0;
    return num;
}

function parseHTMLStats(html, playerName) {
    try {
        const $ = cheerio.load(html);
        
        const stats = {
            kills: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(2) > td:nth-child(2)').text()),
            deaths: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(3) > td:nth-child(2)').text()),
            assists: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(4) > td:nth-child(2)').text()),
            wins: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(5) > td:nth-child(2)').text()),
            losses: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(6) > td:nth-child(2)').text()),
            headshots: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(7) > td:nth-child(2)').text()),
            totalShots: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(10) > td:nth-child(2)').text()),
            totalGames: parseStatText($('#home > div:nth-child(2) > div:nth-child(1) > table > tbody > tr:nth-child(1) > td:nth-child(2)').text()),
            hours: $('#home > div:nth-child(1) > div:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(3) > b').text().trim() || '0'
        };

        stats.kd = stats.deaths > 0 ? (stats.kills / stats.deaths).toFixed(2) : stats.kills > 0 ? '∞' : '0.00';
        stats.wl = stats.losses > 0 ? (stats.wins / stats.losses).toFixed(2) : stats.wins > 0 ? '∞' : '0.00';
        stats.headshotPercentage = stats.totalShots > 0 ? ((stats.headshots / stats.totalShots) * 100).toFixed(1) + '%' : '0.0%';
        
        const weapons = [];
        $('#sort-weapons tbody tr').each((index, row) => {
            const cells = $(row).find('td');
            if (cells.length >= 4) { // Уменьшили до 4, так как звёзды больше не парсим
                const weaponName = $(cells[1]).find('p').text().trim() || $(cells[1]).text().trim();
                const killsText = $(cells[3]).text().trim();
                
                if (weaponName) {
                    const killsNum = parseInt(killsText.replace(/[^\d]/g, '')) || 0;
                    // Убираем парсинг звёзд с сайта
                    weapons.push({
                        weapon: weaponName,
                        kills: killsNum.toString(),
                        killsNum: killsNum
                    });
                }
            }
        });

        const vehicles = [];
        $('#sort-vehicles tbody tr').each((index, row) => {
            const cells = $(row).find('td');
            if (cells.length >= 5) {
                const vehicleName = $(cells[1]).find('p').text().trim() || $(cells[1]).text().trim();
                const killsText = $(cells[3]).text().trim();
                const killsNum = parseInt(killsText.replace(/[^\d]/g, '')) || 0;
                const stars = Math.floor(killsNum / 100);
                
                if (vehicleName) {
                    vehicles.push({
                        vehicle: vehicleName,
                        kills: killsNum.toString(),
                        killsNum: killsNum,
                        stars: '★'.repeat(stars)
                    });
                }
            }
        });

        return {
            player: playerName,
            stats: stats,
            weapons: weapons,
            vehicles: vehicles
        };
    } catch (error) {
        console.error('Ошибка парсинга HTML:', error);
        throw error;
    }
}

async function fetchZLOEmuData(playerName, forceRefresh = false) {
    if (!forceRefresh) {
        const cachedData = getFromCache(playerName);
        if (cachedData) {
            return {
                success: true,
                player: playerName,
                fromCache: true,
                ...cachedData,
                totalScore: xpCalculator.getTotalScoreForPlayer(cachedData)
            };
        }
    }

    try {
        console.log(`Запрос данных для: ${playerName}`);
        
        const axiosInstance = axios.create({
            baseURL: ZLO_API_CONFIG.baseUrl,
            headers: ZLO_API_CONFIG.headers,
            timeout: 15000,
            maxRedirects: 5
        });

        const initialResponse = await axiosInstance.get(ZLO_API_CONFIG.endpoints.userStats);
        
        const $ = cheerio.load(initialResponse.data);
        const csrfToken = $('input[name="_token"]').val() || 
                         $('meta[name="csrf-token"]').attr('content') ||
                         '';
        
        const formData = new URLSearchParams();
        formData.append('name', playerName);
        if (csrfToken) formData.append('_token', csrfToken);
        
        const searchResponse = await axiosInstance.post(ZLO_API_CONFIG.endpoints.userStats, formData, {
            headers: {
                ...ZLO_API_CONFIG.headers,
                'Content-Type': 'application/x-www-form-urlencoded',
                'Referer': `${ZLO_API_CONFIG.baseUrl}${ZLO_API_CONFIG.endpoints.userStats}`,
                'Origin': ZLO_API_CONFIG.baseUrl
            }
        });

        const parsedData = parseHTMLStats(searchResponse.data, playerName);
        
        const processedWeapons = parsedData.weapons.map(item => {
            const killsNum = item.killsNum || parseInt(item.kills.replace(/[^\d]/g, '')) || 0;
            // Вычисляем звёзды: 100 убийств = 1 звезда
            const starCount = Math.floor(killsNum / 100);
            const stars = '★'.repeat(starCount);
            
            return {
                weapon: item.weapon,
                kills: killsNum.toString(),
                killsNum: killsNum,
                stars: stars, // Теперь вычисляем сами
                category: xpCalculator.getWeaponCategory(item.weapon)
            };
        }).sort((a, b) => {
            const killsA = a.killsNum || 0;
            const killsB = b.killsNum || 0;
            return killsB - killsA;
        });

        const processedVehicles = parsedData.vehicles.map(item => {
            const killsNum = item.killsNum || parseInt(item.kills.replace(/[^\d]/g, '')) || 0;
            const starCount = Math.floor(killsNum / 100);
            
            return {
                vehicle: item.vehicle,
                kills: killsNum.toString(),
                killsNum: killsNum,
                stars: '★'.repeat(starCount),
                category: xpCalculator.getVehicleCategory(item.vehicle)
            };
        }).sort((a, b) => {
            const killsA = a.killsNum || 0;
            const killsB = b.killsNum || 0;
            return killsB - killsA;
        });

        const responseData = {
            player: playerName,
            stats: parsedData.stats,
            weapons: processedWeapons,
            vehicles: processedVehicles,
            additional: {
                revenge: '0',
                vehicleDestroy: '0'
            }
        };

        responseData.totalScore = xpCalculator.getTotalScoreForPlayer(responseData);

        if (!forceRefresh) saveToCache(playerName, responseData);

        console.log(`Данные получены. Оружий: ${processedWeapons.length}, Транспорта: ${processedVehicles.length}, Очки: ${responseData.totalScore}`);

        return {
            success: true,
            fromCache: false,
            ...responseData
        };

    } catch (error) {
        console.error('Ошибка получения данных:', error.message);
        
        const cached = getFromCache(playerName);
        if (cached && !forceRefresh) {
            console.log('Используем кеш из-за ошибки');
            cached.totalScore = xpCalculator.getTotalScoreForPlayer(cached);
            return {
                success: true,
                player: playerName,
                fromCache: true,
                ...cached
            };
        }
        
        return {
            success: false,
            error: error.message,
            player: playerName
        };
    }
}

app.post('/api/stats', async (req, res) => {
    const { player, force = false } = req.body;
    
    if (!player) {
        return res.status(400).json({ success: false, error: 'Укажите имя игрока' });
    }
    
    console.log(`Запрос статистики: ${player}${force ? ' (принудительно)' : ''}`);
    
    try {
        const data = await fetchZLOEmuData(player, force);
        
        if (!data.success) {
            const cached = getFromCache(player);
            if (cached) {
                cached.totalScore = xpCalculator.getTotalScoreForPlayer(cached);
                return res.json({
                    success: true,
                    player: player,
                    fromCache: true,
                    ...cached
                });
            }
            return res.status(500).json(data);
        }
        
        res.json(data);
        
    } catch (error) {
        console.error('Серверная ошибка:', error);
        res.status(500).json({
            success: false,
            error: 'Внутренняя ошибка сервера'
        });
    }
});

app.get('/api/players', (req, res) => {
    try {
        const playersPath = path.join(rootDir, 'public', 'players.json');
        if (!fs.existsSync(playersPath)) {
            return res.status(404).json({ success: false, error: 'Файл players.json не найден' });
        }
        
        const playersData = fs.readFileSync(playersPath, 'utf8');
        const parsedData = JSON.parse(playersData);
        
        res.json({ 
            success: true, 
            players: parsedData.players || [] 
        });
    } catch (error) {
        console.error('Ошибка чтения players.json:', error);
        res.status(500).json({ success: false, error: 'Ошибка загрузки списка игроков' });
    }
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        cacheSize: cache.size,
        time: new Date().toISOString()
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(rootDir, 'public', 'index.html'));
});

app.get('*', (req, res) => {
    res.sendFile(path.join(rootDir, 'public', 'index.html'));
});

setInterval(() => {
    const now = Date.now();
    let cleared = 0;
    
    for (const [key, value] of cache.entries()) {
        if (now - value.timestamp > CACHE_DURATION) {
            cache.delete(key);
            cleared++;
        }
    }
    
    if (cleared > 0) console.log(`Очищен кеш: ${cleared} игроков`);
}, 10 * 60 * 1000);

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
    console.log(`📊 API: http://localhost:${PORT}/api/stats`);
    console.log(`👥 Игроки: http://localhost:${PORT}/api/players`);
    console.log(`🎮 XP система: включена`);
});