// ============================================
// БАТАЛФИЛД 3 СТАТИСТИКА - ОСНОВНОЙ СКРИПТ
// ============================================

// ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ И КОНФИГУРАЦИЯ
const Config = {
    ITEMS_PER_PAGE_OPTIONS: [5, 10, 15, 20, 25],
    DEFAULT_ITEMS_PER_PAGE: 10,
    CACHE_DURATION: 5 * 60 * 1000,
    API_TIMEOUT: 15000
};

// СОСТОЯНИЕ ПРИЛОЖЕНИЯ
const AppState = {
    currentPlayer: null,
    isLoading: false,
    playersList: [],
    
    cachedWeaponsData: [],
    cachedVehiclesData: [],
    
    weaponsPagination: {
        currentPage: 1,
        itemsPerPage: Config.DEFAULT_ITEMS_PER_PAGE,
        totalPages: 1
    },
    
    vehiclesPagination: {
        currentPage: 1,
        itemsPerPage: Config.DEFAULT_ITEMS_PER_PAGE,
        totalPages: 1
    },
    
    weaponsSettings: {
        hideZeroKills: true,
        sortDirection: 'desc',
        selectedCategories: ['all']
    },
    
    vehiclesSettings: {
        hideZeroKills: true,
        sortDirection: 'desc',
        selectedCategories: ['all']
    }
};

// КАТЕГОРИИ ОРУЖИЯ (ИСПРАВЛЕНЫ ПУТИ К PNG-ИКОНКАМ)
const WeaponCategories = {
    all: { name: 'Все оружия', icon: 'fa-layer-group' },
    assault: { name: 'Штурмовые винтовки', icon: 'assault.png' },
    carbine: { name: 'Карабины', icon: 'carbine.png' },
    lmg: { name: 'Пулеметы', icon: 'lmg.png' },
    sniper: { name: 'Снайперские', icon: 'sniper.png' },
    shotgun: { name: 'Дробовики', icon: 'shotgun.png' },
    pdw: { name: 'Пистолеты-пулеметы', icon: 'pdw.png' },
    pistol: { name: 'Пистолеты', icon: 'pistol.png' },
    gadget: { name: 'Гаджеты', icon: 'gadget.png' }
};

// КАТЕГОРИИ ТРАНСПОРТА
const VehicleCategories = {
    all: { name: 'Весь транспорт', icon: 'fa-layer-group' },
    tank: { name: 'Танки', icon: 'fa-helicopter' },
    helicopter: { name: 'Вертолеты', icon: 'fa-helicopter' },
    plane: { name: 'Самолеты', icon: 'fa-plane' },
    apc: { name: 'БТР/БМП', icon: 'fa-truck' },
    boat: { name: 'Катера', icon: 'fa-ship' },
    car: { name: 'Автомобили', icon: 'fa-car' },
    aa: { name: 'ПВО', icon: 'fa-shield-alt' },
    other: { name: 'Прочий транспорт', icon: 'fa-vehicle' }
};

// КАРТА КАТЕГОРИЙ ДЛЯ ОРУЖИЯ
const WeaponToCategoryMap = {
    'KH2002': 'assault', 'M320': 'assault', 'M416': 'assault', 'G3A3': 'assault',
    'АЕК-971': 'assault', 'AUG A3': 'assault', 'АН-94': 'assault', 'АК-74М': 'assault',
    'L85A2': 'assault', 'FAMAS': 'assault', 'M16A3': 'assault', 'M26 MASS': 'assault',
    'F2000': 'assault', 'SCAR-L': 'assault',
    'SG553': 'carbine', 'MTAR-21': 'carbine', 'АКС-74У': 'carbine', 'G36C': 'carbine',
    'SCAR-H': 'carbine', 'ACW-R': 'carbine', 'M4A1': 'carbine', 'А-91': 'carbine',
    'QBZ-95B': 'carbine', 'G53': 'carbine',
    'M27 IAR': 'lmg', 'ПКП': 'lmg', 'M60E4': 'lmg', 'M240B': 'lmg',
    'MG36': 'lmg', 'РПК': 'lmg', 'M249': 'lmg', 'L86A2': 'lmg',
    'LSAT': 'lmg', 'TYPE 88': 'lmg', 'QBB-95': 'lmg',
    'M98B': 'sniper', 'СВ-98': 'sniper', 'M40A5': 'sniper', 'СВД': 'sniper',
    'QBU-88': 'sniper', 'JNG-90': 'sniper', 'M417': 'sniper', 'MK11': 'sniper',
    'СКС': 'sniper', 'L96': 'sniper', 'M39': 'sniper',
    '870MCS': 'shotgun', 'DAO-12': 'shotgun', 'SPAS-12': 'shotgun', 'USAS-12': 'shotgun',
    'САЙГА': 'shotgun', 'M1014': 'shotgun', 'MK3A1': 'shotgun',
    'MP7': 'pdw', 'АС ВАЛ': 'pdw', 'UMP-45': 'pdw', 'ПП-2000': 'pdw',
    'P90': 'pdw', 'ПП-19': 'pdw', 'M5K': 'pdw', 'PDW-R': 'pdw',
    'G17C': 'pistol', 'МР-443': 'pistol', 'M1911': 'pistol', '.44 MAGNUM': 'pistol',
    'МР-412': 'pistol', '93R': 'pistol', 'G18': 'pistol', 'M9': 'pistol',
    'РПГ': 'gadget', 'SA-18': 'gadget', 'SMAW': 'gadget', 'JAVELIN': 'gadget',
    'STINGER': 'gadget', 'АРБАЛЕТ': 'gadget', 'ACB-90': 'gadget'
};

// КАРТА КАТЕГОРИЙ ДЛЯ ТРАНСПОРТА
const VehicleToCategoryMap = {
    'M1 ABRAMS': 'tank', 'Т-90А': 'tank',
    'БМП-2М': 'apc', 'LAV-25': 'apc', 'БТР-90': 'apc', 'СПРУТ': 'apc',
    'M1128': 'apc', 'LAV-AD': 'apc', 'AAV-7A1': 'apc', 'ITV': 'apc',
    'БАРСУК': 'apc', 'CENTURION': 'apc', 'БМ(дп)': 'apc', 'БОЕВАЯ МАШИНА': 'apc',
    'MИ-28': 'helicopter', 'AH-1Z': 'helicopter', 'Z-11W': 'helicopter',
    'AH-6J': 'helicopter', 'UH-1Y': 'helicopter', 'КА-60': 'helicopter',
    'F/A-18E': 'plane', 'СУ-35БМ': 'plane', 'F-35': 'plane', 'A-10': 'plane',
    'СУ-25ТМ': 'plane', 'САМОЛЕТ': 'plane',
    '9К22': 'aa', 'M142': 'aa', 'ASRAD': 'aa', 'M220': 'aa',
    '9М133': 'aa', 'ПАНЦИРЬ': 'aa', 'C-RAM': 'aa',
    'ДЕСАНТНЫЙ': 'boat', 'НАДУВНОЙ': 'boat',
    'ГАЗ-3937': 'car', 'КРОССОВЫЙ': 'car', 'КВАДРОЦИКЛ': 'car', 'НОСОРОГ': 'car',
    'ФЕНИКС': 'car', 'ХАМВИ': 'car', 'ПОГРУЗЧИК': 'car', 'ВЕЗДЕХОД': 'car',
    'БМ-23': 'other', 'КАСАТКА': 'other'
};

// ЭЛЕМЕНТЫ DOM
const DOM = {
    currentPlayer: document.getElementById('currentPlayer'),
    playerAvatar: document.getElementById('playerAvatar'),
    refreshBtn: document.getElementById('refreshBtn'),
    changeBtn: document.getElementById('changeBtn'),
    modalClose: document.getElementById('modalClose'),
    totalKills: document.getElementById('totalKills'),
    totalDeaths: document.getElementById('totalDeaths'),
    totalWins: document.getElementById('totalWins'),
    totalHours: document.getElementById('totalHours'),
    kdRatio: document.getElementById('kdRatio'),
    wlRatio: document.getElementById('wlRatio'),
    accuracyRate: document.getElementById('accuracyRate'),
    totalScore: document.getElementById('totalScore'),
    killsCount: document.getElementById('killsCount'),
    deathsCount: document.getElementById('deathsCount'),
    winsCount: document.getElementById('winsCount'),
    lossesCount: document.getElementById('lossesCount'),
    headshotsCount: document.getElementById('headshotsCount'),
    totalShots: document.getElementById('totalShots'),
    statKills: document.getElementById('statKills'),
    statDeaths: document.getElementById('statDeaths'),
    statAssists: document.getElementById('statAssists'),
    statHeadshots: document.getElementById('statHeadshots'),
    statWins: document.getElementById('statWins'),
    statLosses: document.getElementById('statLosses'),
    statWinPercent: document.getElementById('statWinPercent'),
    statTotalGames: document.getElementById('statTotalGames'),
    weaponsTableBody: document.getElementById('weaponsTableBody'),
    vehiclesTableBody: document.getElementById('vehiclesTableBody'),
    playerOptions: document.getElementById('playerOptions'),
    playerModal: document.getElementById('playerModal'),
    weaponsPaginationContainer: null,
    vehiclesPaginationContainer: null
};

// УТИЛИТЫ
const Utils = {
    formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    },

    parseStat(stat) {
        if (stat === null || stat === undefined) return 0;
        
        if (typeof stat === 'number') {
            return isNaN(stat) ? 0 : stat;
        }
        
        if (typeof stat === 'string') {
            const num = parseFloat(stat.replace(/[^\d.]/g, ''));
            return isNaN(num) ? 0 : num;
        }
        
        return 0;
    },

    formatHours(hoursString) {
        if (!hoursString) return '0h 00min';
        const cleaned = hoursString.replace(/[^\dhm\s]/g, '').trim();
        if (cleaned.includes('h') || cleaned.includes('m')) {
            return cleaned;
        }
        const hoursNum = parseFloat(hoursString.replace(/[^\d.]/g, '')) || 0;
        const hours = Math.floor(hoursNum);
        const minutes = Math.round((hoursNum - hours) * 60);
        return `${hours}h ${minutes.toString().padStart(2, '0')}min`;
    },

    showNotification(message, type = 'info', duration = 3000) {
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();
        
        const icons = { 
            loading: 'fa-spinner fa-spin', 
            success: 'fa-check-circle', 
            error: 'fa-exclamation-triangle', 
            info: 'fa-info-circle' 
        };
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `<i class="fas ${icons[type] || 'fa-info-circle'}"></i><span>${message}</span>`;
        document.body.appendChild(notification);
        
        if (type !== 'loading' && duration > 0) {
            setTimeout(() => {
                notification.classList.add('notification-slide-out');
                setTimeout(() => notification.remove(), 300);
            }, duration);
        }
        
        return notification;
    },

    createStars(count) {
        if (count === 0) return '';
        
        const starsPerRow = 10;
        const totalRows = Math.ceil(count / starsPerRow);
        let html = '<div class="stars-container">';
        
        for (let row = 0; row < totalRows; row++) {
            const starsInThisRow = Math.min(starsPerRow, count - (row * starsPerRow));
            html += `<div class="stars-row">`;
            
            for (let i = 0; i < starsInThisRow; i++) {
                const starIndex = row * starsPerRow + i;
                const tenGroup = Math.floor(starIndex / 10);
                const starClasses = ['star-bronze', 'star-silver', 'star-gold', 'star-platinum',
                    'star-diamond', 'star-master', 'star-grandmaster', 'star-legendary',
                    'star-divine', 'star-immortal', 'star-celestial', 'star-godlike',
                    'star-ultimate', 'star-infinity', 'star-rainbow'];
                html += `<span class="star ${starClasses[tenGroup] || 'star-rainbow'}">★</span>`;
            }
            
            html += '</div>';
        }
        
        return html + '</div>';
    },

    getWeaponCategory(weaponName) {
        if (!weaponName) return 'other';
        
        const upperName = weaponName.toUpperCase();
        for (const [weaponKey, category] of Object.entries(WeaponToCategoryMap)) {
            if (upperName.includes(weaponKey)) return category;
        }
        return 'other';
    },

    getVehicleCategory(vehicleName) {
        if (!vehicleName) return 'other';
        
        const upperName = vehicleName.toUpperCase();
        for (const [vehicleKey, category] of Object.entries(VehicleToCategoryMap)) {
            if (upperName.includes(vehicleKey)) return category;
        }
        return 'other';
    },

    getWeaponIcon(weaponName) {
        const category = this.getWeaponCategory(weaponName);
        
        const iconMap = {
            'assault': 'assault.png',
            'carbine': 'carbine.png',
            'lmg': 'lmg.png',
            'shotgun': 'shotgun.png',
            'sniper': 'sniper.png',
            'pdw': 'pdw.png',
            'pistol': 'pistol.png',
            'gadget': 'gadget.png',
            'other': 'fa-gun'
        };
        
        const icon = iconMap[category] || 'fa-gun';
        
        if (icon.endsWith('.png')) {
            // ИСПРАВЛЕНО: путь изменен с /src/client/img/ на /img/
            return `<img src="/img/${icon}" alt="${category}" class="weapon-icon" onerror="this.onerror=null; this.src='https://cdn-icons-png.flaticon.com/512/2206/2206368.png'">`;
        } else {
            return `<i class="fas ${icon}"></i>`;
        }
    },

    getVehicleIcon(vehicleName) {
        const category = this.getVehicleCategory(vehicleName);
        
        const iconMap = {
            'tank': 'fa-helicopter',
            'helicopter': 'fa-helicopter',
            'plane': 'fa-plane',
            'apc': 'fa-truck',
            'boat': 'fa-ship',
            'car': 'fa-car',
            'aa': 'fa-shield-alt',
            'other': 'fa-vehicle'
        };
        
        const icon = iconMap[category] || 'fa-vehicle';
        
        if (icon.endsWith('.png')) {
            // ИСПРАВЛЕНО: путь изменен с /src/client/img/ на /img/
            return `<img src="/img/${icon}" alt="${category}" class="vehicle-icon" onerror="this.onerror=null; this.src='https://cdn-icons-png.flaticon.com/512/2206/2206368.png'">`;
        } else {
            return `<i class="fas ${icon}"></i>`;
        }
    }
};

// ФУНКЦИИ РАБОТЫ С UI
const UI = {
    updateProgressBars(kd, wl, accuracy) {
        const kdValue = Math.min(parseFloat(kd) || 0, 1);
        const kdPercent = (kdValue / 1) * 100;
        document.querySelector('.kd-fill').style.width = `${kdPercent}%`;

        const wlValue = Math.min(parseFloat(wl) || 0, 1);
        const wlPercent = (wlValue / 1) * 100;
        document.querySelector('.wl-fill').style.width = `${wlPercent}%`;

        const accuracyValue = Math.min(parseFloat(accuracy) || 0, 100);
        document.querySelector('.accuracy-fill').style.width = `${accuracyValue}%`;
    },

    resetUI() {
        DOM.totalKills.textContent = '0';
        DOM.totalDeaths.textContent = '0';
        DOM.totalWins.textContent = '0';
        DOM.totalHours.textContent = '0h 00min';
        DOM.kdRatio.textContent = '0.00';
        DOM.wlRatio.textContent = '0.00';
        DOM.accuracyRate.textContent = '0.0%';
        DOM.totalScore.textContent = '0';
        DOM.killsCount.textContent = '0';
        DOM.deathsCount.textContent = '0';
        DOM.winsCount.textContent = '0';
        DOM.lossesCount.textContent = '0';
        DOM.headshotsCount.textContent = '0';
        DOM.totalShots.textContent = '0';
        DOM.statKills.textContent = '0';
        DOM.statDeaths.textContent = '0';
        DOM.statAssists.textContent = '0';
        DOM.statHeadshots.textContent = '0';
        DOM.statWins.textContent = '0';
        DOM.statLosses.textContent = '0';
        DOM.statWinPercent.textContent = '0.0%';
        DOM.statTotalGames.textContent = '0';
        
        this.updateProgressBars('0.00', '0.00', 0);
        
        DOM.weaponsTableBody.innerHTML = `<tr><td colspan="3" class="loading-cell"><i class="fas fa-spinner fa-spin"></i> Загрузка...</td></tr>`;
        DOM.vehiclesTableBody.innerHTML = `<tr><td colspan="3" class="loading-cell"><i class="fas fa-spinner fa-spin"></i> Загрузка...</td></tr>`;
    },

    updateUI(data) {
        if (!data?.stats) {
            Utils.showNotification('Нет данных', 'error', 3000);
            return;
        }
        
        const stats = data.stats;
        const kills = Utils.parseStat(stats.kills);
        const deaths = Utils.parseStat(stats.deaths);
        const wins = Utils.parseStat(stats.wins);
        const losses = Utils.parseStat(stats.losses);
        const hours = stats.hours || '0';
        const headshots = Utils.parseStat(stats.headshots);
        const assists = Utils.parseStat(stats.assists);
        const totalShots = Utils.parseStat(stats.totalShots);
        const totalGames = Utils.parseStat(stats.totalGames);
        
        DOM.totalKills.textContent = Utils.formatNumber(kills);
        DOM.totalDeaths.textContent = Utils.formatNumber(deaths);
        DOM.totalWins.textContent = Utils.formatNumber(wins);
        
        const formattedHours = Utils.formatHours(hours);
        DOM.totalHours.textContent = formattedHours;
        
        DOM.kdRatio.textContent = stats.kd || '0.00';
        DOM.wlRatio.textContent = stats.wl || '0.00';
        DOM.accuracyRate.textContent = stats.headshotPercentage || '0.0%';
        
        this.updateProgressBars(stats.kd || '0.00', stats.wl || '0.00', parseFloat(stats.headshotPercentage) || 0);
        
        DOM.killsCount.textContent = Utils.formatNumber(kills);
        DOM.deathsCount.textContent = Utils.formatNumber(deaths);
        DOM.winsCount.textContent = Utils.formatNumber(wins);
        DOM.lossesCount.textContent = Utils.formatNumber(losses);
        DOM.headshotsCount.textContent = Utils.formatNumber(headshots);
        DOM.totalShots.textContent = Utils.formatNumber(totalShots);
        
        DOM.totalScore.textContent = Utils.formatNumber(data.totalScore || 0);
        
        DOM.statKills.textContent = Utils.formatNumber(kills);
        DOM.statDeaths.textContent = Utils.formatNumber(deaths);
        DOM.statAssists.textContent = Utils.formatNumber(assists);
        DOM.statHeadshots.textContent = Utils.formatNumber(headshots);
        DOM.statWins.textContent = Utils.formatNumber(wins);
        DOM.statLosses.textContent = Utils.formatNumber(losses);
        
        const totalMatches = wins + losses;
        const winPercent = totalMatches > 0 ? ((wins / totalMatches) * 100).toFixed(1) : 0;
        DOM.statWinPercent.textContent = winPercent + '%';
        DOM.statTotalGames.textContent = Utils.formatNumber(totalGames);
        
        AppState.cachedWeaponsData = data.weapons || [];
        AppState.cachedVehiclesData = data.vehicles || [];
        
        AppState.weaponsPagination.currentPage = 1;
        AppState.vehiclesPagination.currentPage = 1;
        
        Tables.updateWeaponsTable();
        Tables.updateVehiclesTable();
    },

    updatePlayersList() {
        if (!DOM.playerOptions) return;
        
        const html = AppState.playersList.length === 0 
            ? '<div class="loading-players"><i class="fas fa-exclamation-triangle"></i> Нет игроков в списке</div>'
            : AppState.playersList.map((player) => `
                <div class="player-option ${AppState.currentPlayer === player.name ? 'active' : ''}" data-player="${player.name}">
                    <div class="option-avatar">
                        <img src="${player.avatar}" alt="${player.name}" onerror="this.src='https://api.dicebear.com/7.x/identicon/svg?seed=${player.name}'">
                    </div>
                    <div class="option-info">
                        <span class="option-name">${player.name}</span>
                        <span class="option-hint">${player.hint || 'Игрок'}</span>
                    </div>
                    <div class="option-status"><i class="fas fa-check-circle"></i></div>
                </div>
            `).join('');
        
        DOM.playerOptions.innerHTML = html;
        
        document.querySelectorAll('.player-option').forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();
                Player.switchPlayer(option.dataset.player, false);
            });
        });
    }
};

// ФУНКЦИИ РАБОТЫ С ТАБЛИЦАМИ И ПАГИНАЦИЕЙ
const Tables = {
    createPagination(type) {
        const pagination = type === 'weapons' ? AppState.weaponsPagination : AppState.vehiclesPagination;
        const settings = type === 'weapons' ? AppState.weaponsSettings : AppState.vehiclesSettings;
        
        let filteredData = type === 'weapons' ? AppState.cachedWeaponsData : AppState.cachedVehiclesData;
        
        filteredData = filteredData.filter(item => {
            if (settings.hideZeroKills && Utils.parseStat(item.kills) === 0) return false;
            if (!settings.selectedCategories.includes('all')) {
                const category = type === 'weapons' 
                    ? Utils.getWeaponCategory(item.weapon) 
                    : Utils.getVehicleCategory(item.vehicle);
                return settings.selectedCategories.includes(category);
            }
            return true;
        });
        
        filteredData.sort((a, b) => {
            const killsA = Utils.parseStat(a.kills);
            const killsB = Utils.parseStat(b.kills);
            return settings.sortDirection === 'desc' ? killsB - killsA : killsA - killsB;
        });
        
        const totalItems = filteredData.length;
        const totalPages = Math.ceil(totalItems / pagination.itemsPerPage);
        
        pagination.totalPages = totalPages;
        if (pagination.currentPage > totalPages && totalPages > 0) {
            pagination.currentPage = totalPages;
        }
        
        const startIndex = (pagination.currentPage - 1) * pagination.itemsPerPage;
        const endIndex = Math.min(startIndex + pagination.itemsPerPage, totalItems);
        const pageData = filteredData.slice(startIndex, endIndex);
        
        return { pageData, totalItems, totalPages };
    },

    renderPagination(type) {
        const pagination = type === 'weapons' ? AppState.weaponsPagination : AppState.vehiclesPagination;
        const { totalItems, totalPages } = this.createPagination(type);
        
        let paginationContainer = type === 'weapons' 
            ? DOM.weaponsPaginationContainer 
            : DOM.vehiclesPaginationContainer;
            
        if (!paginationContainer) {
            paginationContainer = document.createElement('div');
            paginationContainer.className = 'pagination-container';
            
            const tableContainer = type === 'weapons'
                ? DOM.weaponsTableBody.closest('.table-container')
                : DOM.vehiclesTableBody.closest('.table-container');
            
            if (tableContainer) {
                tableContainer.appendChild(paginationContainer);
                
                if (type === 'weapons') {
                    DOM.weaponsPaginationContainer = paginationContainer;
                } else {
                    DOM.vehiclesPaginationContainer = paginationContainer;
                }
            }
        }
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = `
                <div class="pagination-controls">
                    <div class="pagination-info">
                        Показано: ${totalItems} из ${totalItems}
                    </div>
                </div>
            `;
            return;
        }
        
        let pageButtons = '';
        const maxVisiblePages = 5;
        let startPage = Math.max(1, pagination.currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            pageButtons += `
                <button class="page-btn ${i === pagination.currentPage ? 'active' : ''}" 
                        data-page="${i}">
                    ${i}
                </button>
            `;
        }
        
        paginationContainer.innerHTML = `
            <div class="pagination-controls">
                <div class="pagination-info">
                    Показано: ${((pagination.currentPage - 1) * pagination.itemsPerPage) + 1}-${Math.min(pagination.currentPage * pagination.itemsPerPage, totalItems)} из ${totalItems}
                </div>
                <div class="pagination-navigation">
                    <button class="pagination-btn first-page" ${pagination.currentPage === 1 ? 'disabled' : ''}>
                        <i class="fas fa-angle-double-left"></i>
                    </button>
                    <button class="pagination-btn prev-page" ${pagination.currentPage === 1 ? 'disabled' : ''}>
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <div class="pagination-pages">
                        ${pageButtons}
                    </div>
                    <button class="pagination-btn next-page" ${pagination.currentPage === totalPages ? 'disabled' : ''}>
                        <i class="fas fa-chevron-right"></i>
                    </button>
                    <button class="pagination-btn last-page" ${pagination.currentPage === totalPages ? 'disabled' : ''}>
                        <i class="fas fa-angle-double-right"></i>
                    </button>
                    <select class="pagination-select items-per-page">
                        ${Config.ITEMS_PER_PAGE_OPTIONS.map(num => 
                            `<option value="${num}" ${num === pagination.itemsPerPage ? 'selected' : ''}>${num} на странице</option>`
                        ).join('')}
                    </select>
                </div>
            </div>
        `;
        
        this.addPaginationEventListeners(type, paginationContainer);
    },

    addPaginationEventListeners(type, container) {
        const pagination = type === 'weapons' ? AppState.weaponsPagination : AppState.vehiclesPagination;
        
        container.querySelector('.first-page')?.addEventListener('click', () => {
            pagination.currentPage = 1;
            this.updateTable(type);
        });
        
        container.querySelector('.prev-page')?.addEventListener('click', () => {
            if (pagination.currentPage > 1) {
                pagination.currentPage--;
                this.updateTable(type);
            }
        });
        
        container.querySelector('.next-page')?.addEventListener('click', () => {
            if (pagination.currentPage < pagination.totalPages) {
                pagination.currentPage++;
                this.updateTable(type);
            }
        });
        
        container.querySelector('.last-page')?.addEventListener('click', () => {
            pagination.currentPage = pagination.totalPages;
            this.updateTable(type);
        });
        
        container.querySelectorAll('.page-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const page = parseInt(btn.dataset.page);
                if (!isNaN(page) && page !== pagination.currentPage) {
                    pagination.currentPage = page;
                    this.updateTable(type);
                }
            });
        });
        
        container.querySelector('.items-per-page')?.addEventListener('change', (e) => {
            const itemsPerPage = parseInt(e.target.value);
            if (!isNaN(itemsPerPage) && itemsPerPage !== pagination.itemsPerPage) {
                pagination.itemsPerPage = itemsPerPage;
                pagination.currentPage = 1;
                this.updateTable(type);
                
                if (type === 'weapons') {
                    Settings.saveWeaponsSettings();
                } else {
                    Settings.saveVehiclesSettings();
                }
            }
        });
    },

    updateTable(type) {
        if (type === 'weapons') {
            this.updateWeaponsTable();
        } else {
            this.updateVehiclesTable();
        }
    },

    updateWeaponsTable() {
        const { pageData, totalItems } = this.createPagination('weapons');
        
        if (totalItems === 0) {
            DOM.weaponsTableBody.innerHTML = `
                <tr>
                    <td colspan="3" class="loading-cell">
                        <i class="fas fa-filter"></i> Нет данных по выбранным фильтрам
                    </td>
                </tr>
            `;
            
            if (DOM.weaponsPaginationContainer) {
                DOM.weaponsPaginationContainer.innerHTML = `
                    <div class="pagination-controls">
                        <div class="pagination-info">
                            Показано: 0 из 0
                        </div>
                    </div>
                `;
            }
            return;
        }
        
        const html = pageData.map((item) => {
            const killsNum = Utils.parseStat(item.kills);
            const icon = Utils.getWeaponIcon(item.weapon);
            // Вычисляем звёзды: 100 убийств = 1 звезда
            const starCount = Math.floor(killsNum / 100);
            
            return `
                <tr>
                    <td class="weapon-name">${icon}${item.weapon || 'Неизвестно'}</td>
                    <td class="weapon-kills">${Utils.formatNumber(killsNum)}</td>
                    <td class="weapon-stars stars-cell">${Utils.createStars(starCount) || '—'}</td>
                </tr>
            `;
        }).join('');
        
        DOM.weaponsTableBody.innerHTML = html;
        this.renderPagination('weapons');
    },

    updateVehiclesTable() {
        const { pageData, totalItems } = this.createPagination('vehicles');
        
        if (totalItems === 0) {
            DOM.vehiclesTableBody.innerHTML = `
                <tr>
                    <td colspan="3" class="loading-cell">
                        <i class="fas fa-filter"></i> Нет данных по выбранным фильтрам
                    </td>
                </tr>
            `;
            
            if (DOM.vehiclesPaginationContainer) {
                DOM.vehiclesPaginationContainer.innerHTML = `
                    <div class="pagination-controls">
                        <div class="pagination-info">
                            Показано: 0 из 0
                        </div>
                    </div>
                `;
            }
            return;
        }
        
        const html = pageData.map((item) => {
            const killsNum = Utils.parseStat(item.kills);
            const icon = Utils.getVehicleIcon(item.vehicle);
            const starCount = Math.floor(killsNum / 100);
            
            return `
                <tr>
                    <td class="vehicle-name">${icon}${item.vehicle || 'Неизвестно'}</td>
                    <td class="vehicle-kills">${Utils.formatNumber(killsNum)}</td>
                    <td class="vehicle-stars stars-cell">${Utils.createStars(starCount) || '—'}</td>
                </tr>
            `;
        }).join('');
        
        DOM.vehiclesTableBody.innerHTML = html;
        this.renderPagination('vehicles');
    }
};

// ФУНКЦИИ РАБОТЫ С НАСТРОЙКАМИ
const Settings = {
    weaponsSettingsMenu: null,
    vehiclesSettingsMenu: null,

    saveWeaponsSettings() {
        localStorage.setItem('bf3stats_weapons_settings', JSON.stringify(AppState.weaponsSettings));
        localStorage.setItem('bf3stats_weapons_pagination', JSON.stringify({
            itemsPerPage: AppState.weaponsPagination.itemsPerPage
        }));
    },

    saveVehiclesSettings() {
        localStorage.setItem('bf3stats_vehicles_settings', JSON.stringify(AppState.vehiclesSettings));
        localStorage.setItem('bf3stats_vehicles_pagination', JSON.stringify({
            itemsPerPage: AppState.vehiclesPagination.itemsPerPage
        }));
    },

    loadSettings() {
        const weaponsSaved = localStorage.getItem('bf3stats_weapons_settings');
        const weaponsPaginationSaved = localStorage.getItem('bf3stats_weapons_pagination');
        
        if (weaponsSaved) {
            const saved = JSON.parse(weaponsSaved);
            AppState.weaponsSettings.hideZeroKills = saved.hideZeroKills !== undefined ? saved.hideZeroKills : true;
            AppState.weaponsSettings.sortDirection = saved.sortDirection || 'desc';
            AppState.weaponsSettings.selectedCategories = saved.selectedCategories || ['all'];
        }
        
        if (weaponsPaginationSaved) {
            const saved = JSON.parse(weaponsPaginationSaved);
            AppState.weaponsPagination.itemsPerPage = saved.itemsPerPage || Config.DEFAULT_ITEMS_PER_PAGE;
        }
        
        const vehiclesSaved = localStorage.getItem('bf3stats_vehicles_settings');
        const vehiclesPaginationSaved = localStorage.getItem('bf3stats_vehicles_pagination');
        
        if (vehiclesSaved) {
            const saved = JSON.parse(vehiclesSaved);
            AppState.vehiclesSettings.hideZeroKills = saved.hideZeroKills !== undefined ? saved.hideZeroKills : true;
            AppState.vehiclesSettings.sortDirection = saved.sortDirection || 'desc';
            AppState.vehiclesSettings.selectedCategories = saved.selectedCategories || ['all'];
        }
        
        if (vehiclesPaginationSaved) {
            const saved = JSON.parse(vehiclesPaginationSaved);
            AppState.vehiclesPagination.itemsPerPage = saved.itemsPerPage || Config.DEFAULT_ITEMS_PER_PAGE;
        }
    },

    createWeaponsSettingsMenu() {
        const menu = document.createElement('div');
        menu.className = 'settings-side-menu weapons-settings-menu';
        
        menu.innerHTML = `
            <div class="settings-side-header">
                <h3><i class="fas fa-gun"></i> Настройки оружия</h3>
                <button class="settings-side-close-btn">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="settings-side-content">
                <div class="settings-side-section">
                    <h4><i class="fas fa-filter"></i> Фильтры</h4>
                    <div class="settings-side-group">
                        <label class="settings-side-checkbox">
                            <input type="checkbox" id="weapons-hide-zero" ${AppState.weaponsSettings.hideZeroKills ? 'checked' : ''}>
                            <span class="checkmark"></span>
                            <span>Скрыть оружия без убийств</span>
                        </label>
                    </div>
                    <div class="settings-side-group">
                        <label>Сортировка по убийствам:</label>
                        <div class="settings-side-toggle" id="weapons-sort-toggle">
                            <i class="fas fa-sort-amount-${AppState.weaponsSettings.sortDirection === 'desc' ? 'down' : 'up'}"></i>
                            <span>${AppState.weaponsSettings.sortDirection === 'desc' ? 'По убыванию' : 'По возрастанию'}</span>
                        </div>
                    </div>
                </div>
                <div class="settings-side-section">
                    <h4><i class="fas fa-layer-group"></i> Категории</h4>
                    <div class="settings-side-categories">
                        ${Object.entries(WeaponCategories).map(([key, category]) => {
                            const icon = category.icon.endsWith('.png')
                                // ИСПРАВЛЕНО: путь изменен с /src/client/img/ на /img/
                                ? `<img src="/img/${category.icon}" alt="${category.name}" class="category-icon" onerror="this.onerror=null; this.src='https://cdn-icons-png.flaticon.com/512/2206/2206368.png'">`
                                : `<i class="fas ${category.icon}"></i>`;
                            
                            return `
                                <label class="settings-side-category-checkbox">
                                    <input type="checkbox" value="${key}" 
                                        ${AppState.weaponsSettings.selectedCategories.includes(key) ? 'checked' : ''}
                                        ${key === 'all' ? 'data-all="true"' : ''}>
                                    <span class="category-checkmark"></span>
                                    <span class="category-label">${icon}${category.name}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                </div>
                <div class="settings-side-actions">
                    <button class="settings-side-reset-btn" id="reset-weapons-settings">
                        <i class="fas fa-redo"></i> Сбросить фильтры
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(menu);
        this.setupWeaponsSettingsMenu(menu);
        return menu;
    },

    createVehiclesSettingsMenu() {
        const menu = document.createElement('div');
        menu.className = 'settings-side-menu vehicles-settings-menu';
        
        menu.innerHTML = `
            <div class="settings-side-header">
                <h3><i class="fas fa-helicopter"></i> Настройки транспорта</h3>
                <button class="settings-side-close-btn">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="settings-side-content">
                <div class="settings-side-section">
                    <h4><i class="fas fa-filter"></i> Фильтры</h4>
                    <div class="settings-side-group">
                        <label class="settings-side-checkbox">
                            <input type="checkbox" id="vehicles-hide-zero" ${AppState.vehiclesSettings.hideZeroKills ? 'checked' : ''}>
                            <span class="checkmark"></span>
                            <span>Скрыть транспорт без убийств</span>
                        </label>
                    </div>
                    <div class="settings-side-group">
                        <label>Сортировка по убийствам:</label>
                        <div class="settings-side-toggle" id="vehicles-sort-toggle">
                            <i class="fas fa-sort-amount-${AppState.vehiclesSettings.sortDirection === 'desc' ? 'down' : 'up'}"></i>
                            <span>${AppState.vehiclesSettings.sortDirection === 'desc' ? 'По убыванию' : 'По возрастанию'}</span>
                        </div>
                    </div>
                </div>
                <div class="settings-side-section">
                    <h4><i class="fas fa-layer-group"></i> Категории</h4>
                    <div class="settings-side-categories">
                        ${Object.entries(VehicleCategories).map(([key, category]) => {
                            const icon = category.icon.endsWith('.png')
                                // ИСПРАВЛЕНО: путь изменен с /src/client/img/ на /img/
                                ? `<img src="/img/${category.icon}" alt="${category.name}" class="category-icon" onerror="this.onerror=null; this.src='https://cdn-icons-png.flaticon.com/512/2206/2206368.png'">`
                                : `<i class="fas ${category.icon}"></i>`;
                            
                            return `
                                <label class="settings-side-category-checkbox">
                                    <input type="checkbox" value="${key}" 
                                        ${AppState.vehiclesSettings.selectedCategories.includes(key) ? 'checked' : ''}
                                        ${key === 'all' ? 'data-all="true"' : ''}>
                                    <span class="category-checkmark"></span>
                                    <span class="category-label">${icon}${category.name}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                </div>
                <div class="settings-side-actions">
                    <button class="settings-side-reset-btn" id="reset-vehicles-settings">
                        <i class="fas fa-redo"></i> Сбросить фильтры
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(menu);
        this.setupVehiclesSettingsMenu(menu);
        return menu;
    },

    setupWeaponsSettingsMenu(menu) {
        const closeBtn = menu.querySelector('.settings-side-close-btn');
        const hideZeroCheckbox = menu.querySelector('#weapons-hide-zero');
        const sortToggle = menu.querySelector('#weapons-sort-toggle');
        const categoryCheckboxes = menu.querySelectorAll('.settings-side-categories input[type="checkbox"]');
        const resetButton = menu.querySelector('#reset-weapons-settings');
        
        closeBtn.addEventListener('click', () => {
            this.closeAllSettingsMenus();
        });
        
        hideZeroCheckbox.addEventListener('change', (e) => {
            AppState.weaponsSettings.hideZeroKills = e.target.checked;
            Tables.updateWeaponsTable();
            this.saveWeaponsSettings();
        });
        
        sortToggle.addEventListener('click', () => {
            AppState.weaponsSettings.sortDirection = AppState.weaponsSettings.sortDirection === 'desc' ? 'asc' : 'desc';
            const icon = sortToggle.querySelector('i');
            const text = sortToggle.querySelector('span');
            icon.className = `fas fa-sort-amount-${AppState.weaponsSettings.sortDirection === 'desc' ? 'down' : 'up'}`;
            text.textContent = AppState.weaponsSettings.sortDirection === 'desc' ? 'По убыванию' : 'По возрастанию';
            Tables.updateWeaponsTable();
            this.saveWeaponsSettings();
        });
        
        categoryCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const value = e.target.value;
                const isAll = e.target.dataset.all === 'true';
                
                if (isAll && e.target.checked) {
                    categoryCheckboxes.forEach(cb => {
                        if (cb.value !== 'all') cb.checked = false;
                    });
                    AppState.weaponsSettings.selectedCategories = ['all'];
                } else if (e.target.checked) {
                    menu.querySelector('.settings-side-categories input[value="all"]').checked = false;
                    if (!AppState.weaponsSettings.selectedCategories.includes(value)) {
                        AppState.weaponsSettings.selectedCategories.push(value);
                    }
                    AppState.weaponsSettings.selectedCategories = AppState.weaponsSettings.selectedCategories.filter(cat => cat !== 'all');
                } else {
                    AppState.weaponsSettings.selectedCategories = AppState.weaponsSettings.selectedCategories.filter(cat => cat !== value);
                    if (AppState.weaponsSettings.selectedCategories.length === 0) {
                        menu.querySelector('.settings-side-categories input[value="all"]').checked = true;
                        AppState.weaponsSettings.selectedCategories = ['all'];
                    }
                }
                
                Tables.updateWeaponsTable();
                this.saveWeaponsSettings();
            });
        });
        
        resetButton.addEventListener('click', () => {
            AppState.weaponsSettings.hideZeroKills = true;
            AppState.weaponsSettings.sortDirection = 'desc';
            AppState.weaponsSettings.selectedCategories = ['all'];
            
            hideZeroCheckbox.checked = true;
            categoryCheckboxes.forEach(cb => {
                cb.checked = cb.value === 'all';
            });
            
            const icon = sortToggle.querySelector('i');
            const text = sortToggle.querySelector('span');
            icon.className = 'fas fa-sort-amount-down';
            text.textContent = 'По убыванию';
            
            Tables.updateWeaponsTable();
            this.saveWeaponsSettings();
            Utils.showNotification('Фильтры оружия сброшены', 'success');
        });
    },

    setupVehiclesSettingsMenu(menu) {
        const closeBtn = menu.querySelector('.settings-side-close-btn');
        const hideZeroCheckbox = menu.querySelector('#vehicles-hide-zero');
        const sortToggle = menu.querySelector('#vehicles-sort-toggle');
        const categoryCheckboxes = menu.querySelectorAll('.settings-side-categories input[type="checkbox"]');
        const resetButton = menu.querySelector('#reset-vehicles-settings');
        
        closeBtn.addEventListener('click', () => {
            this.closeAllSettingsMenus();
        });
        
        hideZeroCheckbox.addEventListener('change', (e) => {
            AppState.vehiclesSettings.hideZeroKills = e.target.checked;
            Tables.updateVehiclesTable();
            this.saveVehiclesSettings();
        });
        
        sortToggle.addEventListener('click', () => {
            AppState.vehiclesSettings.sortDirection = AppState.vehiclesSettings.sortDirection === 'desc' ? 'asc' : 'desc';
            const icon = sortToggle.querySelector('i');
            const text = sortToggle.querySelector('span');
            icon.className = `fas fa-sort-amount-${AppState.vehiclesSettings.sortDirection === 'desc' ? 'down' : 'up'}`;
            text.textContent = AppState.vehiclesSettings.sortDirection === 'desc' ? 'По убыванию' : 'По возрастанию';
            Tables.updateVehiclesTable();
            this.saveVehiclesSettings();
        });
        
        categoryCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const value = e.target.value;
                const isAll = e.target.dataset.all === 'true';
                
                if (isAll && e.target.checked) {
                    categoryCheckboxes.forEach(cb => {
                        if (cb.value !== 'all') cb.checked = false;
                    });
                    AppState.vehiclesSettings.selectedCategories = ['all'];
                } else if (e.target.checked) {
                    menu.querySelector('.settings-side-categories input[value="all"]').checked = false;
                    if (!AppState.vehiclesSettings.selectedCategories.includes(value)) {
                        AppState.vehiclesSettings.selectedCategories.push(value);
                    }
                    AppState.vehiclesSettings.selectedCategories = AppState.vehiclesSettings.selectedCategories.filter(cat => cat !== 'all');
                } else {
                    AppState.vehiclesSettings.selectedCategories = AppState.vehiclesSettings.selectedCategories.filter(cat => cat !== value);
                    if (AppState.vehiclesSettings.selectedCategories.length === 0) {
                        menu.querySelector('.settings-side-categories input[value="all"]').checked = true;
                        AppState.vehiclesSettings.selectedCategories = ['all'];
                    }
                }
                
                Tables.updateVehiclesTable();
                this.saveVehiclesSettings();
            });
        });
        
        resetButton.addEventListener('click', () => {
            AppState.vehiclesSettings.hideZeroKills = true;
            AppState.vehiclesSettings.sortDirection = 'desc';
            AppState.vehiclesSettings.selectedCategories = ['all'];
            
            hideZeroCheckbox.checked = true;
            categoryCheckboxes.forEach(cb => {
                cb.checked = cb.value === 'all';
            });
            
            const icon = sortToggle.querySelector('i');
            const text = sortToggle.querySelector('span');
            icon.className = 'fas fa-sort-amount-down';
            text.textContent = 'По убыванию';
            
            Tables.updateVehiclesTable();
            this.saveVehiclesSettings();
            Utils.showNotification('Фильтры транспорта сброшены', 'success');
        });
    },

    showWeaponsSettingsMenu() {
        if (!this.weaponsSettingsMenu) {
            this.weaponsSettingsMenu = this.createWeaponsSettingsMenu();
        }
        
        if (this.weaponsSettingsMenu.classList.contains('active')) {
            this.closeAllSettingsMenus();
            return;
        }
        
        this.closeAllSettingsMenus();
        
        const menu = this.weaponsSettingsMenu;
        menu.classList.add('active');
        
        document.addEventListener('click', function closeMenuHandler(e) {
            if (!menu.contains(e.target) && !e.target.closest('.weapons-section .settings-button')) {
                Settings.closeAllSettingsMenus();
                document.removeEventListener('click', closeMenuHandler);
            }
        });
    },

    showVehiclesSettingsMenu() {
        if (!this.vehiclesSettingsMenu) {
            this.vehiclesSettingsMenu = this.createVehiclesSettingsMenu();
        }
        
        if (this.vehiclesSettingsMenu.classList.contains('active')) {
            this.closeAllSettingsMenus();
            return;
        }
        
        this.closeAllSettingsMenus();
        
        const menu = this.vehiclesSettingsMenu;
        menu.classList.add('active');
        
        document.addEventListener('click', function closeMenuHandler(e) {
            if (!menu.contains(e.target) && !e.target.closest('.vehicles-section .settings-button')) {
                Settings.closeAllSettingsMenus();
                document.removeEventListener('click', closeMenuHandler);
            }
        });
    },

    closeAllSettingsMenus() {
        if (this.weaponsSettingsMenu) this.weaponsSettingsMenu.classList.remove('active');
        if (this.vehiclesSettingsMenu) this.vehiclesSettingsMenu.classList.remove('active');
    }
};

// ФУНКЦИИ РАБОТЫ С API И ИГРОКАМИ
const Player = {
    async loadPlayers() {
        try {
            const response = await fetch('/api/players');
            if (!response.ok) throw new Error('Ошибка загрузки игроков');
            const data = await response.json();
            
            if (data.success && data.players) {
                AppState.playersList = data.players;
            } else {
                throw new Error('Некорректный формат данных');
            }
        } catch (error) {
            console.error('Ошибка загрузки игроков:', error);
            try {
                const fallbackResponse = await fetch('/public/players.json');
                const fallbackData = await fallbackResponse.json();
                AppState.playersList = fallbackData.players || [];
            } catch (fallbackError) {
                console.error('Ошибка загрузки резервных данных:', fallbackError);
                AppState.playersList = [];
            }
        }
        UI.updatePlayersList();
    },

    async fetchStats(playerName, force = false) {
        if (AppState.isLoading) return null;
        
        AppState.isLoading = true;
        const notification = Utils.showNotification(`Загрузка ${playerName}...`, 'loading', 0);
        
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), Config.API_TIMEOUT);
            
            const response = await fetch('http://localhost:3000/api/stats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ player: playerName, force: force }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) throw new Error(`Ошибка ${response.status}`);
            
            const data = await response.json();
            
            if (data.success) {
                Utils.showNotification(`${playerName} (${data.fromCache && !force ? 'кеш' : 'сервер'})`, 'success', 2000);
                return data;
            } else {
                throw new Error(data.error || 'Ошибка данных');
            }
            
        } catch (error) {
            console.error('Ошибка запроса:', error);
            let errorMsg = 'Ошибка загрузки';
            if (error.name === 'AbortError') errorMsg = 'Таймаут (15 сек)';
            else if (error.message.includes('Failed to fetch')) errorMsg = 'Сервер не запущен';
            
            Utils.showNotification(`${errorMsg}. Запустите: node server.js`, 'error', 5000);
            return null;
        } finally {
            AppState.isLoading = false;
            if (notification) notification.remove();
        }
    },

    async loadPlayerData(playerName, force = false) {
        if (AppState.isLoading) return;
        
        const player = AppState.playersList.find(p => p.name === playerName);
        if (!player) {
            Utils.showNotification(`Игрок ${playerName} не найден`, 'error', 3000);
            return;
        }
        
        UI.resetUI();
        
        const playerCard = document.getElementById('playerCard');
        if (playerCard) playerCard.classList.add('changing');
        
        setTimeout(() => {
            DOM.currentPlayer.textContent = playerName;
            DOM.playerAvatar.src = player.avatar;
            if (playerCard) playerCard.classList.remove('changing');
        }, 200);
        
        const data = await this.fetchStats(playerName, force);
        if (data) UI.updateUI(data);
    },

    switchPlayer(playerName, force = false) {
        if (AppState.currentPlayer === playerName && !force) return;
        
        AppState.currentPlayer = playerName;
        document.querySelectorAll('.player-option').forEach(option => {
            option.classList.toggle('active', option.dataset.player === playerName);
            const icon = option.querySelector('.option-status i');
            if (icon) icon.style.opacity = option.dataset.player === playerName ? '1' : '0';
        });
        
        this.loadPlayerData(playerName, force);
        DOM.playerModal?.classList.remove('show');
    }
};

// ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
const App = {
    init() {
        Settings.loadSettings();
        Player.loadPlayers();
        
        setTimeout(() => DOM.playerModal?.classList.add('show'), 500);
        
        this.setupEventListeners();
        
        setTimeout(() => {
            if (!AppState.currentPlayer) {
                Utils.showNotification('Выберите игрока для загрузки статистики', 'info', 4000);
            }
        }, 1500);
    },

    setupEventListeners() {
        DOM.changeBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            DOM.playerModal?.classList.add('show');
        });
        
        DOM.modalClose?.addEventListener('click', () => DOM.playerModal?.classList.remove('show'));
        document.querySelector('.modal-overlay')?.addEventListener('click', () => DOM.playerModal?.classList.remove('show'));
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                Settings.closeAllSettingsMenus();
                DOM.playerModal?.classList.remove('show');
            }
        });
        
        DOM.refreshBtn?.addEventListener('click', () => {
            if (AppState.currentPlayer && !AppState.isLoading) {
                Utils.showNotification('Принудительное обновление данных...', 'info', 2000);
                Player.switchPlayer(AppState.currentPlayer, true);
            } else if (!AppState.currentPlayer) {
                Utils.showNotification('Сначала выберите игрока', 'error', 3000);
                DOM.playerModal?.classList.add('show');
            }
        });
        
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                const target = document.querySelector(this.getAttribute('href'));
                target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });
        
        document.querySelectorAll('.weapons-section .settings-button').forEach(btn => 
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                Settings.showWeaponsSettingsMenu();
            }));
        
        document.querySelectorAll('.vehicles-section .settings-button').forEach(btn => 
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                Settings.showVehiclesSettingsMenu();
            }));
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});