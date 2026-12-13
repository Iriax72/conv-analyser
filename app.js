// Références DOM
const textInput = document.querySelector('textarea#chat');
const analyseBtn = document.querySelector('button#analyse');
const resultEmotBtn = document.querySelector('button#result-emot');
const resultSondageBtn = document.querySelector('button#result-sondage');
// const resultsContainer = document.querySelector('div#results');

// Regex
const messageRegex = /^\[(\d{2}\.\d{2}\.\d{2}) (\d{2}:\d{2}:\d{2})\] (.*?): \u200E(.*?)(?:\r?\n|$)/gmu;
const emotRegex = /\p{Extended_Pictographic}(?:\u{1F3FB}-\u{1F3FF}|\uFE0F)?(?:\u200D\p{Extended_Pictographic}(?:\u{1F3FB}-\u{1F3FF}|\uFE0F)?)*/gu;
const sondageRegex = /^SONDAGE  :\n(?:.*?)\n(?:\u200EOPTION  : (?:.*?) \(\d+ votes?\)\n?)*$/u;

// Init
let results = {
    emot: {},
    sondages: {}
}

// Usefull
function isNumber(any) {
    if (typeof any === 'number') {
        return Number.isFinite(any);
    }
    if (typeof any === 'string') {
        const trimmed = any.trim();
        if (trimmed === '') return false;
        return Number.isFinite(Number(trimmed));
    }
    return false;
}

function showClassement(title, classement) {
    const div = document.createElement('div');
    div.classList.add('classement')

    const crossBtn = document.createElement('button');
    crossBtn.innerText = 'X';
    crossBtn.addEventListener('click', () => {
        document.removeChild(div);
    });
    div.appendChild(crossBtn);

    const h2 = document.createElement('h2');
    h2.innerText = title;
    div.appendChild(h2);

    const ul = document.createElement('ul');
    Object.entries(classement).forEach(([person, stat]) => {
        const li = document.createElement('li');
        li.innerText = person + ': ' + stat;
        ul.appendChild(li);
    });
    div.appendChild(ul);

    document.appendChild(div);
}

// Event Listener
analyseBtn.addEventListener('click', () => {
    const chat = textInput.value;
    const decomposition = decompose(chat);
    const sorted = sortByPerson(decomposition)
    results = analyse(sorted);
});

resultEmotBtn.addEventListener('click', () => {
    showClassement(resultEmotBtn.innerText, results.emot);
});

resultSondageBtn.addEventListener('click', () => {
    showClassement(resultSondageBtn.innerText, results.sondages);
})

// Fonctionnement
function decompose(chat) {
    // const regex = /^\[(\d{2}\.\d{2}\.\d{2}) (\d{2}:\d{2}:\d{2})\] (.*?): (.*?)$/gm;
    const decomposition = [];
    for (const match of chat.matchAll(messageRegex)) {
        decomposition.push({
            date: match[1],
            hour: match[2],
            person: match[3],
            content: match[4]
        });
    }
    return decomposition;
}

function sortByPerson(decomposition) {
    const sorted = {};
    decomposition.forEach(message => {
        if (!Array.isArray(sorted[message.person])) {
            sorted[message.person] = [message];
        } else {
            sorted[message.person].push(message);
        }
    });
    return sorted;
}

function analyse(sorted) {
    const results = {
        emot: {},
        sondages: {}
    }
    Object.entries(sorted).forEach(([person, messages]) => {
        messages.forEach(message => {
            // Emojis
            const emojis = [...message.content.matchAll(emotRegex)];
            if (emojis.length > 0) {
                if (!isNumber(results.emot[person])) {
                    results.emot[person] = emojis.length;
                } else {
                    results.emot[person] += emojis.length;
                }
            }
            // Sondages
            const isSondage = sondageRegex.test(message.content);
            if (isSondage) {
                if (!isNumber(results.sondages[person])) {
                    results.sondages[person] = 1;
                } else {
                    results.sondages[person] += 1;
                }
            }
        });
    });
    return results;
}