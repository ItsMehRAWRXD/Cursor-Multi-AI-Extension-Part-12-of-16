// Direct Kimi API integration
const KIMI_API = 'https://api.moonshot.cn/v1/chat/completions';
const KIMI_KEY = 'your_kimi_api_key'; // Get from https://platform.moonshot.cn/

async function queryKimi(message) {
    const response = await fetch(KIMI_API, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${KIMI_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'moonshot-v1-8k',
            messages: [{ role: 'user', content: message }],
            temperature: 0.3
        })
    });
    
    const data = await response.json();
    return data.choices[0].message.content;
}

// Test
queryKimi('Hello Kimi!').then(console.log);