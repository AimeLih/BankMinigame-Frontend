import React from 'react'
import ReactDOM from 'react-dom/client'
import MoneyMinigame from './moneyminigame.jsx'
import './style.css'

ReactDOM.createRoot(document.getElementById('app')).render(
    <React.StrictMode>
        <MoneyMinigame />
    </React.StrictMode>,
)
