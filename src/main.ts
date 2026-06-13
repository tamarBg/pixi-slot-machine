import { Application, Assets, Container, Sprite, Text, TextStyle } from 'pixi.js';

async function initGame() {
    // --- 1. אתחול האפליקציה ---
    const app = new Application();
    await app.init({
        width: 800,
        height: 600,
        backgroundColor: 0x1c1c24,
        antialias: true
    });
    document.body.appendChild(app.canvas);

    // --- 2. טעינת טקסטורות (2 סמלים שונים לגיוון הלוגיקה) ---
    const textureCherry = await Assets.load('/assets/cherry.png');
    const textureSeven = await Assets.load('/assets/seven.png');
    const textures = [textureCherry, textureSeven];

    // --- 3. משתני מצב המשחק (State) ---
    let gameState: 'IDLE' | 'SPINNING' | 'WIN_ANIMATION' = 'IDLE';
    let spinTime = 0;
    const maxSpinTime = 100; // אורך הסיבוב בפריימים

    // --- 4. בניית 3 גלילים (Reels) ---
    const reels: Container[] = [];
    const allSymbols: Sprite[][] = []; // מערך דו-ממדי להחזקת הסמלים
    const numReels = 3;
    const numRows = 3;
    const symbolHeight = 130;
    const reelWidth = 150;

    for (let r = 0; r < numReels; r++) {
        const reelContainer = new Container();
        reelContainer.x = 200 + r * reelWidth; // רווח בין גליל לגליל
        app.stage.addChild(reelContainer);
        reels.push(reelContainer);

        const reelSymbols: Sprite[] = [];
        for (let row = 0; row < numRows; row++) {
            // בחירת טקסטורה אקראית בהתחלה
            const randomTexture = textures[Math.floor(Math.random() * textures.length)];
            const symbol = new Sprite(randomTexture);
            symbol.width = 100;
            symbol.height = 100;
            symbol.anchor.set(0.5);
            symbol.y = row * symbolHeight + 150; // מיקום אנכי

            reelContainer.addChild(symbol);
            reelSymbols.push(symbol);
        }
        allSymbols.push(reelSymbols);
    }

    // --- 5. הוספת טקסט הודעת זכייה ---
    const winStyle = new TextStyle({
        fontFamily: 'Arial',
        fontSize: 46,
        fontWeight: 'bold',
        fill: '#ffd700', // צבע זהב
        stroke: { color: '#000000', width: 6 }, // מסגרת שחורה לטקסט
        dropShadow: { color: '#000000', blur: 4, distance: 6 }
    });
    
    const winText = new Text({ text: '', style: winStyle });
    winText.x = 400;
    winText.y = 500;
    winText.anchor.set(0.5);
    app.stage.addChild(winText);

    // --- 6. פונקציה לחישוב ובדיקת תוצאות (הלוגיקה המרכזית) ---
    function checkWinResults() {
        // נבדוק את השורה האמצעית (אינדקס 1 במערך של השורות)
        const symbolReel0 = allSymbols[0][1].texture;
        const symbolReel1 = allSymbols[1][1].texture;
        const symbolReel2 = allSymbols[2][1].texture;

        // אם כל שלושת הסמלים בשורה האמצעית זהים לחלוטין באותה טקסטורה
        if (symbolReel0 === symbolReel1 && symbolReel1 === symbolReel2) {
            gameState = 'WIN_ANIMATION';
            winText.text = '🎉 YOU WIN! 🎉';
        } else {
            gameState = 'IDLE'; // אין זכייה, חוזרים למצב רגיל
        }
    }

    // --- 7. פונקציה להפעלת הסיבוב (מופעלת בלחיצה) ---
    function startSpin() {
        if (gameState !== 'IDLE') return; // מונע לחיצות כפולות בזמן סיבוב
        
        gameState = 'SPINNING';
        spinTime = 0;
        winText.text = ''; // איפוס טקסט הזכייה
        
        // איפוס גודל הסמלים (במקרה שהיה ניצחון קודם)
        for (let r = 0; r < numReels; r++) {
            for (let row = 0; row < numRows; row++) {
                allSymbols[r][row].scale.set(1);
            }
        }

        // הגרלת תוצאות חדשות מראש לסיבוב הנוכחי
        for (let r = 0; r < numReels; r++) {
            for (let row = 0; row < numRows; row++) {
                const randomTexture = textures[Math.floor(Math.random() * textures.length)];
                allSymbols[r][row].texture = randomTexture;
                // נבלגן זמנית את המיקום בשביל אפקט הריצה
                allSymbols[r][row].y -= 300; 
            }
        }
    }

    // --- 8. יצירת כפתור SPIN פשוט על המסך ---
    const btnStyle = new TextStyle({ fontFamily: 'Arial', fontSize: 24, fill: '#ffffff', fontWeight: 'bold' });
    const spinButton = new Text({ text: 'CLICK TO SPIN', style: btnStyle });
    spinButton.x = 400;
    spinButton.y = 60;
    spinButton.anchor.set(0.5);
    // הפיכת הטקסט לאינטראקטיבי (כמו כפתור)
    spinButton.interactive = true;
    spinButton.cursor = 'pointer';
    // חיבור אירוע לחיצה לפונקציית הסיבוב
    spinButton.on('pointerdown', startSpin);
    app.stage.addChild(spinButton);

    // --- 9. ה-Game Loop המרכזי ---
    let pulseTime = 0;
    app.ticker.add((ticker) => {
        
        if (gameState === 'SPINNING') {
            spinTime += ticker.deltaTime;

            // הזזת הסמלים למטה
            for (let r = 0; r < numReels; r++) {
                for (let row = 0; row < numRows; row++) {
                    const symbol = allSymbols[r][row];
                    symbol.y += 30; // מהירות ריצה
                    
                    const targetY = row * symbolHeight + 150;
                    if (symbol.y > targetY) {
                        symbol.y = targetY; // קיבוע זמני
                    }
                }
            }

            // סיום הסיבוב ומעבר לבדיקת תוצאות
            if (spinTime > maxSpinTime) {
                checkWinResults();
            }
        } 
        // אפקט ויזואלי חגיגי בזמן ניצחון (WIN_ANIMATION)
        else if (gameState === 'WIN_ANIMATION') {
            pulseTime += 0.1;
            // חישוב גל סינוס קטן ליצירת פעימה חלקה (גודל שמשתנה בין 1 ל-1.2)
            const scaleAmount = 1 + Math.sin(pulseTime) * 0.1;
            
            // נפעיל את האפקט רק על השורה האמצעית המנצחת (אינדקס 1)
            allSymbols[0][1].scale.set(scaleAmount);
            allSymbols[1][1].scale.set(scaleAmount);
            allSymbols[2][1].scale.set(scaleAmount);
        } 
        // מצב המתנה (IDLE) - החלקת מיקומים אלסטית רגילה
        else if (gameState === 'IDLE') {
            for (let r = 0; r < numReels; r++) {
                for (let row = 0; row < numRows; row++) {
                    const symbol = allSymbols[r][row];
                    const targetY = row * symbolHeight + 150;
                    const diff = targetY - symbol.y;
                    symbol.y += diff * 0.2; // חזרה חלקה למקום
                }
            }
        }
    });

    console.log("Game state, logic, and spin interactions are fully ready!");
}

initGame().catch((err) => {
    console.error(err);
});