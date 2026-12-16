// Références DOM
const textInput = document.querySelector('input#chat');
const resultEmotBtn = document.querySelector('button#result-emot');
const resultSondageBtn = document.querySelector('button#result-sondage');
const resultsLinkBtn = document.querySelector('button#result-link');
const resultCapslock = document.querySelector('button#result-capslock');
const resultSoloEmots = document.querySelector('button#solo-emots');
const resultDodoBtn = document.querySelector('button#dodo');
const resultBiereBtn = document.querySelector('button#biere');
const resultHTagBtn = document.querySelector('button#result-htag');
const resultDiversiteBtn = document.querySelector('button#diversite');
const resultMotUtiliseBtn = document.querySelector('button#mot-utilise');

// Valeurs arbitraires
const dodoHours = [23, 0, 1, 2, 3, 4, 5, 6]

// Regex
const messageRegex = /^\u200E?\[(\d{2}\.\d{2}\.\d{2}) (\d{2}:\d{2}:\d{2})\] (.*?): \u200E?(.*?)(?:\r?\n)/gmu;
const emotRegex = /\p{Extended_Pictographic}(?:\u{1F3FB}-\u{1F3FF}|\uFE0F)?(?:\u200D\p{Extended_Pictographic}(?:\u{1F3FB}-\u{1F3FF}|\uFE0F)?)*/gu;
const sondageRegex = /^SONDAGE  :\n(?:.*?)\n(?:\u200EOPTION  : (?:.*?) \(\d+ votes?\)(?:\n|$))+$/u;
const linkRegex = /https?:\/\/.+?(?:\/(?:.*?)(?:$|(?= |\n|\r))|$|(?= |\n|\r))/g;
const capslockRegex = /^[A-Z][A-Z ]+$/;
const soloEmotsRegex = /^(?:\p{Extended_Pictographic}(?:\u{1F3FB}-\u{1F3FF}|\uFE0F)?(?:\u200D\p{Extended_Pictographic}(?:\u{1F3FB}-\u{1F3FF}|\uFE0F)?)*)+$/u;
const biereRegex = /bi(?:e|è)res?/gi;
const htagRegex = /(?:^#|#[^ ])/;
const motsRegex = /(\p{L}+(?:-\p{L}+)?'?)/giu;

// Init
let results = {}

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
    crossBtn.classList.add('cross-btn');
    crossBtn.innerText = 'X';
    crossBtn.addEventListener('click', () => {
        div.remove();
    });
    div.appendChild(crossBtn);

    const h2 = document.createElement('h2');
    h2.innerText = title;
    div.appendChild(h2);

    const ul = document.createElement('ul');
    const entries = Object.entries(classement);
    if (entries[0][1] instanceof Set) {
        entries.sort(([, a], [, b]) => b.size - a.size);
    } else if (entries[0][1] instanceof Number) {
        entries.sort(([, a], [, b]) => b - a);
    }
    if (entries.length === 0) {
        ul.innerText = "Aucune donnée trouvée";
    } else {
        entries.forEach(([name, value]) => {
            if (value instanceof Set) {
                value = [...value].join(', ');
            }
            const li = document.createElement('li');
            let toShow = String(value);
            if (value instanceof Set) {
                toShow = '(' + String(value.size) + ') ' + toShow;
            }
            li.innerText = name + ':  ' + toShow;
            ul.appendChild(li);
        });
    }
    div.appendChild(ul);

    document.body.appendChild(div);
}

// Event Listeners
textInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const chat = await file.text();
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

resultsLinkBtn.addEventListener('click', () => {
    showClassement(resultsLinkBtn.innerText, results.link);
});

resultCapslock.addEventListener('click', () => {
    showClassement(resultCapslock.innerText, results.capslock);
});

resultSoloEmots.addEventListener('click', () => {
    showClassement(resultSoloEmots.innerText, results.soloEmots);
});

resultDodoBtn.addEventListener('click', () => {
    showClassement(resultDodoBtn.innerText, results.dodo);
});

resultBiereBtn.addEventListener('click', () => {
    showClassement(resultBiereBtn.innerText, results.biere);
});

resultHTagBtn.addEventListener('click', () => {
    showClassement(resultHTagBtn.innerText, results.htag);
});

resultDiversiteBtn.addEventListener('click', () => {
    showClassement(resultDiversiteBtn.innerText, results.diversite);
});

resultMotUtiliseBtn.addEventListener('click', () => {
    showClassement(resultMotUtiliseBtn.innerText, results.motUtilise)
})

// Fonctionnement
function decompose(chat) {
    const decomposition = [];
    const matches = [...chat.matchAll(messageRegex)];

    matches.forEach((match, index) => {
        const contentStart = match.index + match[0].length;
        const contentEnd = index + 1 < matches.length
            ? matches[index + 1].index
            : chat.length;
        let content = chat.slice(contentStart, contentEnd);
        content = content.replace(/^(\r?\n)/u, '');
        content = content.replace(/\r?\n$/u, '');

        const firstLine = match[4].replace(/^\u200e/u, '');
        content = content
            ? firstLine + '\n' + content
            : firstLine;
        content = content.replace(/\r\n/gu, '\n');

        decomposition.push({
            date: match[1],
            hour: match[2],
            person: match[3],
            content: content
        });
    });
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
        sondages: {},
        link: {},
        capslock: {},
        soloEmots: {},
        dodo: {},
        biere: {},
        htag: {},
        diversite: {},
        motUtilise: {}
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
            // Diversite
            if (emojis.length > 0) {
                if (!(results.diversite[person] instanceof Set)) {
                    results.diversite[person] = new Set();
                }
                emojis.forEach(emot => results.diversite[person].add(emot[0]));
            }
            // Sondages
            const isSondage = sondageRegex.test(message.content);
            if (isSondage) {
                if (!isNumber(results.sondages[person])) {
                    results.sondages[person] = 1;
                } else {
                    results.sondages[person]++;
                }
            }
            // Liens
            const link = [...message.content.matchAll(linkRegex)];
            if (link.length > 0) {
                if (!isNumber(results.link[person])) {
                    results.link[person] = link.length;
                } else {
                    results.link[person] += link.length;
                }
            }
            // Caps lock
            const isCapslock = capslockRegex.test(message.content);
            if (isCapslock) {
                if (!isNumber(results.capslock[person])) {
                    results.capslock[person] = 1;
                } else {
                    results.capslock[person]++;
                }
            }
            // Solo Emots
            const isSoloEmots = soloEmotsRegex.test(message.content);
            if (isSoloEmots) {
                if (!isNumber(results.soloEmots[person])) {
                    results.soloEmots[person] = 1;
                } else {
                    results.soloEmots[person]++;
                }
            }
            // dodo
            const isDodoTime = dodoHours.includes(Number(message.hour.slice(0, 2)));
            if (isDodoTime) {
                if (!isNumber(results.dodo[person])) {
                    results.dodo[person] = 1;
                } else {
                    results.dodo[person]++;
                }
            }
            // Biere
            const biereMentions = [...message.content.matchAll(biereRegex)];
            if (biereMentions.length > 0) {
                if (!isNumber(results.biere[person])) {
                    results.biere[person] = biereMentions.length;
                } else {
                    results.biere[person] += biereMentions.length;
                }
            }
            // htag
            const isHTagForm = htagRegex.test(message.content);
            if (isHTagForm) {
                if (!isNumber(results.htag[person])) {
                    results.htag[person] = 1;
                } else {
                    results.htag[person]++;
                }
            }
            // Mot utilisé
            const mots = [...message.content.matchAll(motsRegex)];
            mots.forEach(mot => {
                if (!isNumber(results.motUtilise[mot])) {
                    results.motUtilise[mot] = 1;
                } else {
                    results.motUtilise[mot]++;
                }
            });
        });
    });
    return results;
}