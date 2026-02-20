// When to Send - Base Gas Timing Helper

const BASE_RPC = 'https://mainnet.base.org';
const ETH_PRICE = 1980; // Fallback

const GAS_LIMITS = {
    ethTransfer: 21000,
    tokenTransfer: 65000,
    swap: 200000,
    nftMint: 150000
};

document.addEventListener('DOMContentLoaded', () => {
    fetchGas();
    document.getElementById('refreshBtn').addEventListener('click', fetchGas);
});

async function fetchGas() {
    const btn = document.getElementById('refreshBtn');
    btn.disabled = true;
    btn.textContent = '⏳ Loading...';
    
    try {
        // Get current gas
        const gasGwei = await getCurrentGas();
        
        // Update display
        document.getElementById('currentGas').textContent = gasGwei.toFixed(3);
        
        // Calculate costs in USD
        const gasWei = gasGwei * 1e9;
        const ethPrice = await getEthPrice();
        
        updateCosts(gasWei, ethPrice);
        updateRecommendation(gasGwei);
        
    } catch (e) {
        console.error(e);
        document.getElementById('recommendation').innerHTML = 
            '<span class="icon">❌</span><span class="text">Error loading gas</span>';
    } finally {
        btn.disabled = false;
        btn.textContent = '🔄 Refresh';
    }
}

async function getCurrentGas() {
    const rpcUrls = [
        'https://mainnet.base.org',
        'https://base.llamarpc.com'
    ];
    
    for (const url of rpcUrls) {
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    method: 'eth_gasPrice',
                    params: [],
                    id: 1
                })
            });
            const data = await res.json();
            if (data.result) {
                return parseInt(data.result, 16) / 1e9;
            }
        } catch(e) {
            continue;
        }
    }
    return 0.001; // Fallback
}

async function getEthPrice() {
    try {
        const res = await fetch('https://api.coinbase.com/v2/prices/ETH-USD/spot');
        const data = await res.json();
        return parseFloat(data.data.amount);
    } catch {
        return ETH_PRICE;
    }
}

function updateCosts(gasWei, ethPrice) {
    const costs = {
        ethCost: GAS_LIMITS.ethTransfer * gasWei * ethPrice / 1e18,
        tokenCost: GAS_LIMITS.tokenTransfer * gasWei * ethPrice / 1e18,
        swapCost: GAS_LIMITS.swap * gasWei * ethPrice / 1e18,
        nftCost: GAS_LIMITS.nftMint * gasWei * ethPrice / 1e18
    };
    
    document.getElementById('ethCost').textContent = '~$' + costs.ethCost.toFixed(2);
    document.getElementById('tokenCost').textContent = '~$' + costs.tokenCost.toFixed(2);
    document.getElementById('swapCost').textContent = '~$' + costs.swapCost.toFixed(2);
    document.getElementById('nftCost').textContent = '~$' + costs.nftCost.toFixed(2);
}

function updateRecommendation(gasGwei) {
    const rec = document.getElementById('recommendation');
    let icon, text, className;
    
    if (gasGwei < 0.01) {
        icon = '✅';
        text = 'Perfect time to send! Very cheap.';
        className = 'good';
    } else if (gasGwei < 0.05) {
        icon = '👍';
        text = 'Good time to send. Normal fees.';
        className = 'okay';
    } else if (gasGwei < 0.1) {
        icon = '⚠️';
        text = 'Fees are elevated. Wait if you can.';
        className = 'high';
    } else {
        icon = '🛑';
        text = 'Very expensive! Definitely wait.';
        className = 'bad';
    }
    
    rec.className = 'recommendation-box ' + className;
    rec.innerHTML = `<span class="icon">${icon}</span><span class="text">${text}</span>`;
}
