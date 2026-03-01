
import { logPasswordAttempt } from "./firebase-config.js";

let passwordStrengthHistory = [];
let currentStrength = 0;

function checkPasswordStrength(password){

    let strength = 0;
    let feedback = [];
    let bonusPoints = 0;

    const resultBasic = basicPasswordCheck(password);
    strength += resultBasic.strength;
    feedback.push(...resultBasic.feedback)

    const resultBonus = bonusPasswordCheck(password);
    bonusPoints += resultBonus.bonusPoints;
    feedback.push(...resultBonus.feedback)

    const finalStrength = Math.max(0, Math.min(5, strength + bonusPoints));

    return {
        strength: finalStrength,
        feedback: feedback,
        criteria: {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*()_+{}:"|<>?[\]\;',./]/.test(password),
        }
    };
}

function basicPasswordCheck (password){

    let strength = 0;
    let feedback = [];

    if (password.length >= 8){
        strength +=1;
        document.getElementById('length').classList.add('valid');
    } else {
        document.getElementById('length').classList.remove('valid');
        feedback.push('Password too short');
    }

    if(/[A-Z]/.test(password)){
        strength+=1;
        document.getElementById('uppercase').classList.add('valid');
    } else {
        document.getElementById('uppercase').classList.remove('valid');
        feedback.push('Add at least one uppercase letter');
    }

    if(/[a-z]/.test(password)){
        strength+=1;
        document.getElementById('lowercase').classList.add('valid');
    } else {
        document.getElementById('lowercase').classList.remove('valid');
        feedback.push('Add at least one lowercase letter');
    }

    if(/[0-9]/.test(password)){
        strength+=1;
        document.getElementById('number').classList.add('valid');
    } else {
        document.getElementById('number').classList.remove('valid');
        feedback.push('Add at least one number');
    }

    if(/[!@#$%^&*()_+{}:"|<>?[\]\;',./]/.test(password)){
        strength+=1;
        document.getElementById('special').classList.add('valid');
    } else {
        document.getElementById('special').classList.remove('valid');
        feedback.push('Add at least one special character');
    }

    return { strength, feedback };
}

function bonusPasswordCheck(password){

    let bonusPoints = 0;
    let feedback = [];

    if (password.length >= 12){
        bonusPoints += 0.5;
    }
    if (password.length >= 16){
        bonusPoints += 0.5;
    }
    if (/12345|password|qwerty|admin|letmein/i.test(password)){
        bonusPoints -= 1;
        feedback.push('Avoid common patterns');
    }
    if (/(.)\1{3,}/.test(password)){
        bonusPoints -= 0.5;
        feedback.push('Avoid repeated characters');
    }
    
    return { bonusPoints, feedback };
}

function updateStrengthMeter(strength){
    const strengthBar = document.getElementById('strengthBar');
    const strengthText = document.getElementById('strengthText');
    const resultContainer = document.getElementById('resultContainer');

    const percentage = (strength / 5) * 100;

    strengthBar.style.width = percentage + '%';

    strengthBar.classList.remove('very-weak', 'weak', 'fair', 'good', 'strong');
    resultContainer.classList.remove('very-weak', 'weak', 'fair', 'good', 'strong', 'reset');

    if (strength <= 1){
        strengthBar.classList.add('very-weak');
        strengthText.textContent = 'Very Weak';
        strengthText.style.color = '#dc3545';
        strengthText.style.backgroundColor = '#f8d7da';
        resultContainer.classList.add('very-weak');
    } else if (strength <= 2){
        strengthBar.classList.add('weak');
        strengthText.textContent = 'Weak';
        strengthText.style.color = '#fd7e14';
        strengthText.style.backgroundColor = '#fdf4e6';
        resultContainer.classList.add('weak');
    } else if (strength <= 3){
        strengthBar.classList.add('fair');
        strengthText.textContent = 'Fair';
        strengthText.style.color = '#ffc107';
        strengthText.style.backgroundColor = '#fff9e6';
        resultContainer.classList.add('fair');
    } else if (strength <= 4){
        strengthBar.classList.add('good');
        strengthText.textContent = 'Good';
        strengthText.style.color = '#20c997';
        strengthText.style.backgroundColor = '#e6f9f5';
        resultContainer.classList.add('good');
    } else {
        strengthBar.classList.add('strong');
        strengthText.textContent = 'Very Strong';
        strengthText.style.color = '#28a745';
        strengthText.style.backgroundColor = '#e8f5e8';
        resultContainer.classList.add('strong');
    } 

    currentStrength = strength;
}

window.togglePassword = function(){
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.querySelector('.toggle-btn');

    if (passwordInput.type === 'password'){
        passwordInput.type = 'text';
        toggleBtn.textContent = '🙈'
        toggleBtn.setAttribute('aria-label', 'Show password');
    } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = '👁️'
        toggleBtn.setAttribute('aria-label', 'Hide password');
    }
};

let debounceTimer;
function handlePasswordInput(){
    const passwordInput = document.getElementById('password');
    const password = passwordInput.value;

    clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {
        if(password.length === 0) {
            document.getElementById('strengthBar').style.width = '0%';
            document.getElementById('strengthText').textContent = 'Here will show your password strength';
            document.getElementById('strengthText').style.color = '#666';
            document.getElementById('strengthText').style.backgroundColor = '#f8f9fa';
        resultContainer.classList.remove('very-weak', 'weak', 'fair', 'good', 'strong', 'reset');
            document.getElementById('resultContainer').classList.add('reset');
            document.getElementById('crackTime').textContent = '0hr 0m 0sec';

            const requirements = ['length', 'uppercase', 'lowercase', 'number', 'special'];
            requirements.forEach(req => {
                document.getElementById(req).classList.remove('valid');
            });

            return;
        }

        const result = checkPasswordStrength(password);
        updateStrengthMeter(result.strength);
        InputPasswordCrackingTime(password)

        try {
            logPasswordAttempt(result.strength, result.criteria);
            document.getElementById('firebaseStatus').classList.remove('hidden');
        } catch (error) {
            console.error("Firebase log failed:", error);
        }

        passwordStrengthHistory.push({
            timestamp: new Date().toISOString(),
            strength: result.strength,
            length: password.length,
            criteria: result.criteria
        });

        if (passwordStrengthHistory.length > 10){
            passwordStrengthHistory.shift();
        }
        
        console.log('PasswordAnalysis:', {
            strength:result.strength,
            feedback:result.feedback,
            criteria: result.criteria
        });
    }, 300);
}

function InputPasswordCrackingTime(password) {
    let combinationsPerSecond = 1000000000; // Assumption
    let passwordEntropy = calculatePasswordEntropy(password);
    let crackTimeInSeconds =Math.pow(2, passwordEntropy) / combinationsPerSecond;

    let formattedCrackTime = formatTime(crackTimeInSeconds);
    document.getElementById('crackTime').textContent = formattedCrackTime;
}

function calculatePasswordEntropy(password) {
    let charsetSize = 72; // total character set (26 lowercase + 26 uppercase + 10 digits + 10 special)
    let passwordLength = password.length;
    return passwordLength * Math.log2(charsetSize);
}

function formatTime(seconds){
    let hours = Math.floor(seconds / 3600);
    let minutes = Math.floor((seconds % 3600) / 60);
    let secs = Math.floor(seconds % 60);

    return hours + 'hr ' + minutes + 'min ' + secs + 'sec ';
}

function initializePasswordApp(){
    const passwordInput = document.getElementById('password');
    passwordInput.addEventListener('input', handlePasswordInput);
}

document.addEventListener('DOMContentLoaded', initializePasswordApp);
