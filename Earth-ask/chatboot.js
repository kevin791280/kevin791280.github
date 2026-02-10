let userLang = "es"; // Idioma por defecto
let conversationMemory = []; // Para simular memoria de la conversación

// Cambiar idioma cuando el usuario seleccione otro
document.getElementById('language-select').addEventListener('change', (e) => {
    userLang = e.target.value;
});

// Eventos de envío
document.getElementById('send-btn').addEventListener('click', sendMessage);
document.getElementById('user-input').addEventListener('keypress', function(e){
    if(e.key === 'Enter') sendMessage();
});

// Función para elegir aleatoriamente un elemento de un array
function randomChoice(arr){
    return arr[Math.floor(Math.random() * arr.length)];
}

// ------------------ FUNCIÓN PARA MOSTRAR MENSAJES CON TARJETA ------------------
function displayMessageCard(message, sender, imageURL=null, linkURL=null){
    const chatBox = document.getElementById('chat-box');
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', sender);

    const card = document.createElement('div');
    card.style.backgroundColor = sender==='bot' ? '#e0e0e0' : '#d1ffd6';
    card.style.padding = '10px';
    card.style.borderRadius = '12px';
    card.style.marginBottom = '10px';
    card.style.textAlign = sender==='bot' ? 'left' : 'right';
    card.style.wordWrap = 'break-word';

    const textNode = document.createElement('p');
    textNode.textContent = message;
    textNode.style.margin = '0 0 5px 0';
    card.appendChild(textNode);

    if(imageURL){
        const img = document.createElement('img');
        img.src = imageURL;
        img.alt = message;
        img.style.maxWidth = '100%';
        img.style.borderRadius = '8px';
        img.style.marginBottom = '5px';
        card.appendChild(img);
    }

    if(linkURL){
        const link = document.createElement('a');
        link.href = linkURL;
        link.target = "_blank";
        link.textContent = "Ver más";
        link.style.display = "inline-block";
        link.style.marginTop = "5px";
        link.style.color = "#0077cc";
        card.appendChild(link);
    }

    messageElement.appendChild(card);
    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// ------------------ ENVIAR MENSAJE ------------------
function sendMessage(){
    const inputField = document.getElementById('user-input');
    const userInput = inputField.value.trim();
    if(!userInput) return;
    displayMessageCard(userInput,'user');
    conversationMemory.push({sender:"user", text:userInput});
    inputField.value = '';
    getBotResponse(userInput);
}

// ------------------ OBTENER CHISTES ------------------
async function getJokeFromAPI(lang = "es"){
    const url = `https://v2.jokeapi.dev/joke/Any?lang=${encodeURIComponent(lang)}`;
    try{
        const response = await fetch(url);
        const data = await response.json();
        if(data.error) return "No pude encontrar un chiste ahora 😅";
        if(data.type === "single") return data.joke;
        if(data.type === "twopart") return `${data.setup} — ${data.delivery}`;
        return "No pude obtener chiste 😅";
    }catch{
        return "No pude obtener chiste 😅";
    }
}

// ------------------ DETECTAR ERRORES ORTOGRÁFICOS ------------------
async function detectSpelling(query){
    const url = `https://${userLang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&namespace=0&format=json&origin=*`;
    try{
        const response = await fetch(url);
        const data = await response.json();
        return (data[1] && data[1].length>0) ? data[1][0] : query;
    }catch{
        return query;
    }
}

// ------------------ BÚSQUEDA WIKIPEDIA ------------------
async function searchWikipedia(query){
    const url = `https://${userLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
    try{
        const response = await fetch(url);
        if(!response.ok) throw new Error();
        const data = await response.json();
        return data.extract || null;
    }catch{
        return null;
    }
}

// ------------------ BÚSQUEDA DUCKDUCKGO ------------------
async function searchDuckDuckGo(query){
    const langMap = {es:"es-es",en:"us-en",fr:"fr-fr",pt:"pt-br",it:"it-it",ru:"ru-ru"};
    const kl = langMap[userLang] || "us-en";
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1&kl=${kl}`;
    try{
        const response = await fetch(url);
        const data = await response.json();
        if(data.AbstractText) return data.AbstractText;
        if(data.RelatedTopics && data.RelatedTopics.length>0) return data.RelatedTopics[0].Text;
        return null;
    }catch{
        return null;
    }
}

// ------------------ BUSCAR IMÁGENES ------------------
async function getImageForQuery(query){
    try{
        // Usamos Unsplash sin API key
        const response = await fetch(`https://source.unsplash.com/400x300/?${encodeURIComponent(query)}`);
        return response.url;
    }catch{
        return null;
    }
}

// ------------------ HUGGING FACE PARA RESPUESTAS HUMANAS ------------------
async function getHuggingFaceResponse(text){
    try {
        const response = await fetch(
            "https://api-inference.huggingface.co/models/facebook/blenderbot-400M-distill",
            {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({ inputs: text })
            }
        );
        const data = await response.json();
        return data?.generated_text || "Hmm, no entendí eso 😅";
    } catch (e) {
        return "Ups, estas en beta 😢";
    }
}

// ------------------ TRADUCIR TEXTO ------------------
async function translateText(text,targetLang=userLang){
    const url = "https://libretranslate.de/translate";
    try{
        const response = await fetch(url,{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({q:text,source:"auto",target:targetLang,format:"text"})
        });
        const data = await response.json();
        return data.translatedText || text;
    }catch{
        return text;
    }
}

// ------------------ RESPUESTA DEL BOT ------------------
async function getBotResponse(userInput){
    const text = userInput.toLowerCase();
    let botResponse = '';

    // Respuestas simples predefinidas
    const greetings = ["¡Hola! 😊 ¿Cómo estás?", "¡Hey! 😎 ¿Qué tal tu día?", "¡Hola! 👋 Me alegra verte"];
    const farewells = ["¡Adiós! 👋 Que tengas un lindo día", "Nos vemos pronto 😊", "Hasta luego 😎"];

    if(text.includes('hola')) botResponse = randomChoice(greetings);
    else if(text.includes('adios')) botResponse = randomChoice(farewells);
    else if(text.includes('chiste') || text.includes('broma') || text.includes('divertido')){
        botResponse = await getJokeFromAPI(userLang);
    } 
    else {
        // Intentar obtener info factual
        let correctedWord = await detectSpelling(userInput);
        let result = await searchWikipedia(correctedWord);
        if(!result) result = await searchDuckDuckGo(correctedWord);

        if(result){
            botResponse = correctedWord.toLowerCase() !== userInput.toLowerCase()
                ? `¿Quisiste decir "${correctedWord}"?\n\n${result}`
                : result;
        } else {
            // Si no hay info, usamos Hugging Face para respuestas humanas
            botResponse = await getHuggingFaceResponse(userInput);
        }

        botResponse = await translateText(botResponse, userLang);
    }

    const image = await getImageForQuery(userInput);
    conversationMemory.push({sender:"bot", text:botResponse});
    setTimeout(()=>displayMessageCard(botResponse,'bot',image),1000);
}
