const fs = require('fs');
const path = require('path');

class XPCalculator {
  constructor() {
    this.config = this.loadConfig();
  }

  loadConfig() {
    try {
      const configPath = path.join(__dirname, '..', 'client', 'data', 'xp-config.json');
      const configData = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(configData);
    } catch (error) {
      console.error('Ошибка загрузки конфига XP:', error);
      return {
        points: {
          weaponCategories: {
            assault: 50, carbine: 45, lmg: 55, sniper: 60, shotgun: 40,
            pdw: 35, pistol: 25, gadget: 70, other: 30
          },
          vehicleCategories: {
            tank: 100, helicopter: 80, plane: 90, apc: 70, aa: 75,
            boat: 40, car: 30, other: 50
          },
          bonuses: { headshot: 30, assist: 25, revenge: 50, vehicleDestroy: 60 },
          gameResults: { win: 500, loss: -200, death: -50 }
        }
      };
    }
  }

  safeParseNumber(value) {
    if (value === null || value === undefined) return 0;
    
    if (typeof value === 'number') {
      return isNaN(value) ? 0 : value;
    }
    
    if (typeof value === 'string') {
      const cleaned = value.replace(/[^\d.]/g, '');
      const num = parseFloat(cleaned);
      return isNaN(num) ? 0 : num;
    }
    
    return 0;
  }

  getWeaponCategory(weaponName) {
    if (!weaponName) return 'other';
    
    const upperName = weaponName.toUpperCase();
    
    const weaponMap = {
      'assault': ['KH2002', 'M320', 'M416', 'G3A3', 'АЕК-971', 'AUG A3', 'АН-94', 'АК-74М', 
                 'L85A2', 'FAMAS', 'M16A3', 'M26 MASS', 'F2000', 'SCAR-L'],
      'carbine': ['SG553', 'MTAR-21', 'АКС-74У', 'G36C', 'SCAR-H', 'ACW-R', 'M4A1', 
                 'А-91', 'QBZ-95B', 'G53'],
      'lmg': ['M27 IAR', 'ПКП ПЕЧЕНЕГ', 'M60E4', 'M240B', 'MG36', 'РПК-74М', 'M249', 
             'L86A2', 'LSAT', 'TYPE 88 РП', 'QBB-95'],
      'sniper': ['M98B', 'СВ-98', 'M40A5', 'СВД', 'QBU-88', 'JNG-90', 'M417', 
                'MK11 MOD 0', 'СКС', 'L96', 'M39 EMR'],
      'shotgun': ['870MCS', 'DAO-12', 'SPAS-12', 'USAS-12', 'САЙГА-12K', 'M1014', 'MK3A1'],
      'pdw': ['MP7', 'АС ВАЛ', 'UMP-45', 'ПП-2000', 'P90', 'ПП-19', 'M5K', 'PDW-R'],
      'pistol': ['G17C', 'МР-443', 'M1911', '.44 MAGNUM', 'МР-412 REX', '93R', 'G18', 
                'M9', 'G17C С ГЛУШИТЕЛЕМ', 'M1911 С ГЛУШИТЕЛЕМ', 'M1911 ТАКТИЧ.', 
                '.44 С ОПТ. ПРИЦЕЛОМ', 'M1911 С-ТАКТИЧ.', 'M9 С ГЛУШИТЕЛЕМ', 'M9 ТАКТИЧ.', 
                'МР-443 ТАКТИЧ.', 'МР-443 С ГЛУШИТЕЛЕМ'],
      'gadget': ['РПГ-7В2', 'SA-18 ИГЛА', 'SMAW', 'FGM-148 JAVELIN', 'FIM-92 STINGER', 
                'АРБАЛЕТ С ПРИЦЕЛОМ', 'АРБАЛЕТ', 'ACB-90']
    };
    
    for (const [category, weapons] of Object.entries(weaponMap)) {
      for (const weapon of weapons) {
        if (upperName.includes(weapon.toUpperCase())) {
          return category;
        }
      }
    }
    return 'other';
  }

  getVehicleCategory(vehicleName) {
    if (!vehicleName) return 'other';
    
    const upperName = vehicleName.toUpperCase();
    
    const vehicleMap = {
      'tank': ['M1 ABRAMS', 'Т-90А'],
      'apc': ['БМП-2М', 'LAV-25', 'БТР-90', 'СПРУТ-СД', 'M1128', 'LAV-AD', 'AAV-7A1 AMTRAC', 
             'ITV GROWLER', 'БАРСУК', 'CENTURION', 'БМ(дп)', 'БОЕВАЯ МАШИНА ВДВ'],
      'helicopter': ['MИ-28', 'AH-1Z VIPER', 'Z-11W', 'AH-6J LITTLE BIRD', 'UH-1Y ВЕНОМ', 
                    'КА-60 КАСАТКА'],
      'plane': ['F/A-18E SUPER HORNET', 'СУ-35БМ', 'F-35', 'A-10 ТАНДЕРБОЛТ', 
               'СУ-25ТМ', 'САМОЛЕТ ПОДДЕРЖКИ'],
      'aa': ['9К22 ТУНГУСКА-М', 'M142', 'ASRAD', 'M220 TOW', '9М133 КОРНЕТ', 
            'ПАНЦИРЬ-С1', 'C-RAM', 'ВЕЗДЕХОД С СИСТЕМОЙ ASRAD', 'ВОДНИК С ЗРК'],
      'boat': ['ДЕСАНТНЫЙ КОРАБЛЬ', 'НАДУВНОЙ КАТЕР'],
      'car': ['ГАЗ-3937 ВОДНИК', 'КРОССОВЫЙ МОТОЦИКЛ', 'КВАДРОЦИКЛ', 'НОСОРОГ', 
             'ФЕНИКС', 'ХАМВИ M1114', 'ПОГРУЗЧИК', 'ВЕЗДЕХОД']
    };
    
    for (const [category, vehicles] of Object.entries(vehicleMap)) {
      for (const vehicle of vehicles) {
        if (upperName.includes(vehicle.toUpperCase())) {
          return category;
        }
      }
    }
    return 'other';
  }

  calculateTotalScore(playerStats) {
    let totalScore = 0;
    let weaponScore = 0;
    let vehicleScore = 0;
    let bonusScore = 0;
    let gameResultScore = 0;
    
    if (!playerStats || !playerStats.stats) {
      console.log('[XP] Ошибка: playerStats или playerStats.stats отсутствуют');
      return 0;
    }
    
    const kills = this.safeParseNumber(playerStats.stats.kills);
    const deaths = this.safeParseNumber(playerStats.stats.deaths);
    const wins = this.safeParseNumber(playerStats.stats.wins);
    const losses = this.safeParseNumber(playerStats.stats.losses);
    const assists = this.safeParseNumber(playerStats.stats.assists);
    const headshots = this.safeParseNumber(playerStats.stats.headshots);
    
    console.log(`[XP] Статистика игрока: убийств=${kills}, смертей=${deaths}, побед=${wins}, поражений=${losses}, помощь=${assists}, хэдшоты=${headshots}`);
    
    // РАСЧЕТ ОЧКОВ ЗА ОРУЖИЕ
    if (playerStats.weapons && Array.isArray(playerStats.weapons)) {
      playerStats.weapons.forEach(weapon => {
        const weaponKills = this.safeParseNumber(weapon.kills);
        const category = weapon.category || this.getWeaponCategory(weapon.weapon);
        const pointsPerKill = this.config.points.weaponCategories[category] || 0;
        
        if (pointsPerKill > 0) {
          weaponScore += weaponKills * pointsPerKill;
        }
      });
      console.log(`[XP] Очки за оружие: ${weaponScore}`);
      totalScore += weaponScore;
    }
    
    // РАСЧЕТ ОЧКОВ ЗА ТРАНСПОРТ
    if (playerStats.vehicles && Array.isArray(playerStats.vehicles)) {
      playerStats.vehicles.forEach(vehicle => {
        const vehicleKills = this.safeParseNumber(vehicle.kills);
        const category = vehicle.category || this.getVehicleCategory(vehicle.vehicle);
        const pointsPerKill = this.config.points.vehicleCategories[category] || 0;
        
        if (pointsPerKill > 0) {
          vehicleScore += vehicleKills * pointsPerKill;
        }
      });
      console.log(`[XP] Очки за транспорт: ${vehicleScore}`);
      totalScore += vehicleScore;
    }
    
    // РАСЧЕТ БОНУСОВ
    if (this.config.points.bonuses.headshot > 0) {
      const headshotBonus = headshots * this.config.points.bonuses.headshot;
      bonusScore += headshotBonus;
      console.log(`[XP] Бонус за хэдшоты: ${headshotBonus}`);
    }
    
    if (this.config.points.bonuses.assist > 0) {
      const assistPoints = assists * this.config.points.bonuses.assist;
      bonusScore += assistPoints;
      console.log(`[XP] Очки за помощь: ${assistPoints}`);
    }
    
    totalScore += bonusScore;
    
    // РАСЧЕТ ОЧКОВ ЗА ИГРЫ
    const winPoints = wins * this.config.points.gameResults.win;
    gameResultScore += winPoints;
    console.log(`[XP] Очки за победы: ${winPoints} (${wins} побед × ${this.config.points.gameResults.win})`);
    
    const lossPenalty = losses * this.config.points.gameResults.loss;
    gameResultScore += lossPenalty;
    if (losses > 0) {
      console.log(`[XP] Штраф за поражения: ${lossPenalty}`);
    }
    
    const deathPenalty = deaths * this.config.points.gameResults.death;
    gameResultScore += deathPenalty;
    if (deaths > 0 && this.config.points.gameResults.death < 0) {
      console.log(`[XP] Штраф за смерти: ${deathPenalty}`);
    }
    
    totalScore += gameResultScore;
    
    // ДОПОЛНИТЕЛЬНЫЕ БОНУСЫ
    if (playerStats.additional) {
      if (playerStats.additional.revenge && this.config.points.bonuses.revenge > 0) {
        const revengeCount = this.safeParseNumber(playerStats.additional.revenge);
        const revengeBonus = revengeCount * this.config.points.bonuses.revenge;
        bonusScore += revengeBonus;
        totalScore += revengeBonus;
        console.log(`[XP] Бонус за месть: ${revengeBonus}`);
      }
      
      if (playerStats.additional.vehicleDestroy && this.config.points.bonuses.vehicleDestroy > 0) {
        const vehicleDestroyCount = this.safeParseNumber(playerStats.additional.vehicleDestroy);
        const vehicleDestroyBonus = vehicleDestroyCount * this.config.points.bonuses.vehicleDestroy;
        bonusScore += vehicleDestroyBonus;
        totalScore += vehicleDestroyBonus;
        console.log(`[XP] Бонус за уничтожение техники: ${vehicleDestroyBonus}`);
      }
    }
    
    // ВЫВОД ИТОГОВОЙ СТАТИСТИКИ
    console.log(`[XP] Итоговая статистика:`);
    console.log(`[XP]   Оружие: ${weaponScore}`);
    console.log(`[XP]   Транспорт: ${vehicleScore}`);
    console.log(`[XP]   Бонусы: ${bonusScore}`);
    console.log(`[XP]   Результаты игр: ${gameResultScore}`);
    console.log(`[XP]   ВСЕГО: ${totalScore}`);
    
    return Math.max(0, totalScore);
  }

  getTotalScoreForPlayer(playerStats) {
    return this.calculateTotalScore(playerStats);
  }
}

module.exports = XPCalculator;