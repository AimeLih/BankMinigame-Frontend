import React, { useState, useEffect } from 'react';

import { DollarSign, Target, Calendar, Zap, Coins, Dice6, Building2, ChevronRight, TrendingUp, Star } from 'lucide-react';

const MoneyMinigame = () => {
    const [gameState, setGameState] = useState('start');
    const [username, setUsername] = useState('');
    const [player, setPlayer] = useState(null);
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('');
    const [currentGoal, setCurrentGoal] = useState(0);
    const [actionsRemaining, setActionsRemaining] = useState(3);
    const [loading, setLoading] = useState(false);
    const [showBankModal, setShowBankModal] = useState(false);
    const [bankAction, setBankAction] = useState('');
    const [bankAmount, setBankAmount] = useState('');

    //const baseURL = `http://localhost:8080/api/Money%20mini%20game%20web`;

    const baseURL = `${import.meta.env.VITE_API_URL}/api/Money%20mini%20game%20web`;


    //'http://localhost:8080/api/Money%20mini%20game%20web'

    const showMessage = (msg, type = '') => {
        setMessage(msg);
        setMessageType(type);

        // Extract actions from message - look for various patterns
        const actionsMatch = msg.match(/Actions left: (\d+)/i) ||
            msg.match(/Actions remaining: (\d+)/i) ||
            msg.match(/(\d+) actions left/i);

        if (actionsMatch) {
            setActionsRemaining(parseInt(actionsMatch[1]));
        }

        // If day is complete or failed, explicitly set actions to 0
        if (msg.includes('complete') || msg.includes('Failed') || msg.includes('Game Over')) {
            setActionsRemaining(0);
        }

        const goalMatch = msg.match(/Goal: ([\d.]+)/);
        if (goalMatch) {
            setCurrentGoal(parseFloat(goalMatch[1]));
        }
    };

    const updateGameState = async () => {
        try {
            const response = await fetch(`${baseURL}/status`);
            if (response.ok) {
                const playerData = await response.json();
                setPlayer(playerData);
            }
        } catch (error) {
            console.error('Error updating game state:', error);
        }
    };

    const startGame = async () => {
        if (!username.trim()) {
            showMessage('Please enter a username!', 'error');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${baseURL}/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `username=${encodeURIComponent(username)}`
            });

            const result = await response.text();

            if (response.ok) {
                await updateGameState();
                setGameState('playing');
                showMessage(result, 'success');
            } else {
                showMessage('Failed to start game: ' + result, 'error');
            }
        } catch (error) {
            showMessage('Error connecting to server. Make sure your backend is running on localhost:8080', 'error');
        } finally {
            setLoading(false);
        }
    };

    const performAction = async (choice, amount = null) => {
        if (actionsRemaining <= 0) {
            showMessage('No actions remaining! Advance to next day.', 'warning');
            return;
        }

        setLoading(true);
        try {
            let url = `${baseURL}/action`;
            let body = `choice=${choice}`;

            if (amount !== null && amount !== undefined) {
                body += `&amount=${amount}`;
            }

            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body
            });

            const result = await response.text();

            if (response.ok) {
                // Update game state first to get latest player data
                await updateGameState();

                // Then update message and actions from the response
                showMessage(result);

                if (result.includes('Game Over') || result.includes('Failed')) {
                    setGameState('gameOver');
                    setActionsRemaining(0);
                } else if (result.includes('complete')) {
                    setActionsRemaining(0);
                }
            } else {
                showMessage('Action failed: ' + result, 'error');
            }
        } catch (error) {
            showMessage('Error performing action: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const nextDay = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${baseURL}/next-day`, {
                method: 'POST'
            });

            const result = await response.text();

            if (response.ok) {
                // Update game state first
                await updateGameState();

                // Extract actions from response or set to 3 for new day
                const actionsMatch = result.match(/Actions left: (\d+)/);
                if (actionsMatch) {
                    setActionsRemaining(parseInt(actionsMatch[1]));
                } else if (!result.includes('Game Over')) {
                    setActionsRemaining(3); // New day starts with 3 actions
                }

                if (result.includes('Game Over')) {
                    showMessage(result, 'error');
                    setGameState('gameOver');
                    setActionsRemaining(0);
                } else {
                    showMessage(result, 'success');
                }
            } else {
                showMessage('Failed to advance day: ' + result, 'error');
            }
        } catch (error) {
            showMessage('Error advancing day: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleBankAction = (action) => {
        setBankAction(action);
        setBankAmount('');
        setShowBankModal(true);
    };

    const executeBankAction = async () => {
        const amount = parseInt(bankAmount);
        if (isNaN(amount) || amount <= 0) {
            showMessage('Please enter a valid amount!', 'error');
            return;
        }

        const choice = bankAction === 'deposit' ? 3 : 4;
        await performAction(choice, amount);
        setShowBankModal(false);
        setBankAmount('');
    };

    const resetGame = () => {
        setGameState('start');
        setPlayer(null);
        setMessage('');
        setUsername('');
        setActionsRemaining(3);
        setCurrentGoal(0);
        setShowBankModal(false);
        setBankAmount('');
    };

    const StatCard = ({ icon: Icon, value, label, bgColor }) => (
        <div className={`${bgColor} rounded-2xl p-4 shadow-xl transform hover:scale-105 transition-all duration-300 hover:shadow-2xl`}>
            <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white bg-opacity-20 flex-shrink-0">
                    <Icon className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                    <div className="text-2xl font-bold text-white">{value}</div>
                    <div className="text-sm text-white text-opacity-90 uppercase tracking-wide">{label}</div>
                </div>
            </div>
        </div>
    );

    const ActionButton = ({ icon: Icon, title, description, onClick, disabled, bgColor }) => (
        <button
            onClick={onClick}
            disabled={disabled || loading}
            className={`group relative ${bgColor} hover:opacity-90 text-white rounded-2xl p-6 shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-3xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transform active:scale-95`}
        >
            <div className="flex items-center gap-4">
                <div className="p-3 bg-white bg-opacity-20 rounded-xl">
                    <Icon className="w-8 h-8" />
                </div>
                <div className="text-left flex-1">
                    <h3 className="font-bold text-xl mb-1">{title}</h3>
                    <p className="text-sm text-white text-opacity-90">{description}</p>
                </div>
                <ChevronRight className="w-6 h-6 opacity-70 group-hover:opacity-100 transition-all" />
            </div>
        </button>
    );

    if (gameState === 'start') {
        return (
            <div className="min-h-screen w-full bg-gradient-to-br from-purple-600 via-pink-600 to-red-600 flex items-center justify-center p-4">
                <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-3xl p-8 w-full shadow-2xl border border-white border-opacity-20">
                    <div className="text-center mb-8">
                        <h1 className="text-5xl font-black text-white mb-4">MONEY QUEST</h1>
                        <p className="text-xl text-white">Test your luck and strategy to maximize your wealth!</p>
                    </div>

                    <div className="space-y-4">
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && startGame()}
                            placeholder="Enter your username"
                            maxLength={20}
                            className="w-full px-4 py-3 border-2 border-white border-opacity-30 rounded-xl focus:border-yellow-400 focus:outline-none transition-colors text-lg bg-white bg-opacity-10 text-white placeholder-white placeholder-opacity-70"
                        />
                        <button
                            onClick={startGame}
                            disabled={loading}
                            className="w-full bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                        >
                            {loading ? 'Starting...' : 'Start Game'}
                        </button>
                    </div>

                    {message && (
                        <div className={`mt-6 p-4 rounded-xl ${
                            messageType === 'error' ? 'bg-red-500 bg-opacity-20 text-red-100' :
                                messageType === 'success' ? 'bg-green-500 bg-opacity-20 text-green-100' :
                                    'bg-blue-500 bg-opacity-20 text-blue-100'
                        }`}>
                            {message}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-purple-600 via-pink-600 to-red-600 p-6">
            <div className="w-full max-w-none">
                <div className="text-center mb-8">
                    <h1 className="text-6xl font-black text-white mb-4">MONEY QUEST</h1>
                    {player && (
                        <p className="text-2xl text-white">Welcome back, <span className="text-yellow-300">{player.username}</span>!</p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
                    <StatCard
                        icon={DollarSign}
                        value={player ? `$${player.money}` : '$0'}
                        label="Money"
                        bgColor="bg-gradient-to-br from-green-500 to-green-700"
                    />
                    <StatCard
                        icon={Target}
                        value={currentGoal ? `$${Math.round(currentGoal)}` : '$0'}
                        label="Goal"
                        bgColor="bg-gradient-to-br from-red-500 to-red-700"
                    />
                    <StatCard
                        icon={Building2}
                        value={player ? `$${player.bank}` : '$0'}
                        label="Bank"
                        bgColor="bg-gradient-to-br from-blue-500 to-blue-700"
                    />
                    <StatCard
                        icon={Calendar}
                        value={player ? player.day : '0'}
                        label="Day"
                        bgColor="bg-gradient-to-br from-purple-500 to-purple-700"
                    />
                    <StatCard
                        icon={Zap}
                        value={actionsRemaining}
                        label="Actions"
                        bgColor="bg-gradient-to-br from-yellow-500 to-orange-600"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <ActionButton
                        icon={Coins}
                        title="Collect Money"
                        description={`Collect $${player ? 500 * Math.max(1, player.day) : 500} guaranteed`}
                        onClick={() => performAction(1)}
                        disabled={gameState === 'gameOver' || actionsRemaining <= 0}
                        bgColor="bg-gradient-to-br from-green-500 to-green-700"
                    />
                    <ActionButton
                        icon={Dice6}
                        title="Take a Chance"
                        description="Random chance to double your money!"
                        onClick={() => performAction(2)}
                        disabled={gameState === 'gameOver' || actionsRemaining <= 0}
                        bgColor="bg-gradient-to-br from-red-500 to-pink-600"
                    />
                    <ActionButton
                        icon={TrendingUp}
                        title="Bank Deposit"
                        description="Save money in your vault"
                        onClick={() => handleBankAction('deposit')}
                        disabled={gameState === 'gameOver' || actionsRemaining <= 0}
                        bgColor="bg-gradient-to-br from-yellow-500 to-orange-600"
                    />
                    <ActionButton
                        icon={Building2}
                        title="Bank Withdraw"
                        description="Withdraw from your vault"
                        onClick={() => handleBankAction('withdraw')}
                        disabled={gameState === 'gameOver' || actionsRemaining <= 0}
                        bgColor="bg-gradient-to-br from-purple-500 to-indigo-600"
                    />
                </div>

                {message.includes('complete') && !message.includes('Game Over') && (
                    <div className="mb-8">
                        <ActionButton
                            icon={Star}
                            title="ADVANCE TO NEXT DAY"
                            description="Continue your journey"
                            onClick={nextDay}
                            bgColor="bg-gradient-to-br from-cyan-500 to-blue-600"
                        />
                    </div>
                )}

                <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-white border-opacity-20">
                    <div className={`text-lg font-semibold text-center ${
                        messageType === 'error' ? 'text-red-200' :
                            messageType === 'success' ? 'text-green-200' :
                                messageType === 'warning' ? 'text-yellow-200' :
                                    'text-white'
                    }`}>
                        {message || 'Welcome to Money Quest! Reach your daily goal with strategic moves!'}
                    </div>
                </div>

                {gameState === 'gameOver' && (
                    <div className="text-center mt-8">
                        <button
                            onClick={resetGame}
                            className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 hover:scale-105 shadow-2xl text-xl"
                        >
                            Play Again
                        </button>
                    </div>
                )}

                {showBankModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
                            <h3 className="text-2xl font-bold mb-4 text-gray-800">
                                {bankAction === 'deposit' ? 'Deposit Money' : 'Withdraw Money'}
                            </h3>
                            <p className="text-gray-600 mb-4">
                                {bankAction === 'deposit'
                                    ? `You have $${player?.money || 0} available to deposit`
                                    : `You have $${player?.bank || 0} in your bank account`
                                }
                            </p>
                            <input
                                type="number"
                                value={bankAmount}
                                onChange={(e) => setBankAmount(e.target.value)}
                                placeholder="Enter amount"
                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none mb-4 text-lg"
                                min="1"
                            />
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowBankModal(false)}
                                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={executeBankAction}
                                    disabled={!bankAmount || loading}
                                    className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                >
                                    {bankAction === 'deposit' ? 'Deposit' : 'Withdraw'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MoneyMinigame;