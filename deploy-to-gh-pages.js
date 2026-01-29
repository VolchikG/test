const fs = require('fs-extra');
const path = require('path');

async function prepareForGitHubPages() {
    const publicDir = path.join(__dirname, 'public');
    const deployDir = path.join(__dirname, 'gh-pages');
    
    await fs.remove(deployDir);
    await fs.ensureDir(deployDir);

    await fs.copy(publicDir, deployDir);
    
    await fs.copy(path.join(__dirname, 'public/img'), path.join(deployDir, 'img'));
    
    await fs.copy(path.join(__dirname, 'src/client/css'), path.join(deployDir, 'css'));
    await fs.copy(path.join(__dirname, 'src/client/js'), path.join(deployDir, 'js'));
    await fs.copy(path.join(__dirname, 'src/client/data'), path.join(deployDir, 'data'));
    
    const apiData = {
        message: "На GitHub Pages API не работает. Запустите локально для полной функциональности.",
        players: [
            { id: 1, name: "Librester", avatar: "https://i.pinimg.com/1200x/db/c5/aa/dbc5aa6c7c75f8cd7c6f7e46cba80ed5.jpg", hint: "Великий танкист" },
            { id: 2, name: "VolchikN", avatar: "https://i.pinimg.com/736x/50/03/f9/5003f968e46cba4a980ff5539752c30d.jpg", hint: "Снайпер с калиматором" },
            { id: 3, name: "m00nery", avatar: "https://i.pinimg.com/1200x/b5/c7/d5/b5c7d5cf39934c8bc278650a592a9d2b.jpg", hint: "Король стрельбы" }
        ]
    };
    
    await fs.writeJson(path.join(deployDir, 'api', 'players.json'), apiData, { spaces: 2 });
    
    console.log('✅ Проект подготовлен для GitHub Pages');
    console.log('📁 Папка: gh-pages/');
    console.log('🚀 Теперь можно залить на GitHub');
}

prepareForGitHubPages().catch(console.error);