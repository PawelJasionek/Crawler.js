// const fetchingData = async () => {
//     const response = await fetch('https://pokeapi.co/api/v2/pokemon', {
//         method: 'GET',
//         mode: 'cors',
//         keepalive: 'yes',
//         headers: {
//             'Content-Type' : 'application-json'
//         }
//     });

//     let result = await response.json();

//     console.dir(result, {depth: null, colors: true, showHidden: true});
//     console.log(result.results.length)
// } 

// const showHeaders = async () => {
//     const resp = await fetch('https://pokeapi.co/api/v2/pokemon');

//     console.log(resp);
// }



// const fetchIPAddress = async (domain) => {
//     const resp = await fetch(`https://cloudflare-dns.com/dns-query?name=${domain}&type=A`, {
//         headers: {
//             'accept' : 'application/dns-json'
//         }
//     });

//     const result = await resp.json();

//     if(result){
        
//         console.log(result);
//     }else{
//         console.log(error)
//     }
// }


// const getURLData = (url) => {
//     const urlObject = new URL(url);

//     console.dir(urlObject, {depth: null, color: true, showHidden: true});
//     for (const element in urlObject) {
//             console.log(element, " ", urlObject[element]);
//     }   
//     let newURLSearchParams = new URLSearchParams([['girlfriend', 'anita'], ['mom', 'grizelda'], ['father', 'roman']]);

//     urlObject.search+= "&"+newURLSearchParams.toString()


//     console.log(urlObject.toString())
    
//     console.log(Object.getOwnPropertyDescriptors(urlObject.searchParams));
//     console.log('json', urlObject.toJSON())
// }

//web scraper

import {JSDOM} from 'jsdom';

let foundURLs = new Map();

const normalizeURL = (stringUrl) => {
    const urlFromString = new URL(stringUrl);
    const hostPath = urlFromString.hostname.concat(urlFromString.pathname);
    if (hostPath.length > 0 && hostPath[hostPath.length - 1] === "/") {
        return hostPath.slice(0, -1);
    }
    return hostPath;
}

const normalizedUrl = normalizeURL(process.argv[2]);
foundURLs.set(normalizedUrl, 0);



const getAllURLsFromHTML = async (htmlBody, baseUrl, foundURLs) => {
    let dom = new JSDOM(htmlBody);
    let links = dom.window.document.querySelectorAll('a');

    for (const link of links) {


        if(link.href[0] === '/'){
            let concatedUrl = `http://${baseUrl.concat(link.href)}`;
            if(foundURLs.has(concatedUrl)){
                foundURLs.set(concatedUrl, foundURLs.get(concatedUrl)+1);
            }else{
                foundURLs.set(concatedUrl, 1);
                console.log("actively crawling ", concatedUrl);
                try{
                    await getAllURLsFromHTML(await fetchHTMLBody(concatedUrl), normalizedUrl, foundURLs)
                }catch(err){
                    console.log("Error in a fetch ", err.message, " on Page ", concatedUrl)
                            }

                }
            }else if(link.href.startsWith('http') && baseUrl.startsWith(new URL(link.href).hostname)){
                if(foundURLs.has(link.href)){
                    foundURLs.set(link.href, foundURLs.get(link.href)+1);
                }else{
                    foundURLs.set(link.href, 1);
                    console.log("actively crawling ", link.href);
                    try{
                        await getAllURLsFromHTML(await fetchHTMLBody(link.href), normalizedUrl, foundURLs);
                    }catch(err){
                        console.log("Error in a fetch ", err.message, " on Page ", link.href)
                    }   
                }
            }

    
    }
}

const fetchHTMLBody = async (currentUrl) => {
    // console.log("!!!!!Protocol: ",new URL(currentUrl).protocol);
    //     let formattedUrl = new URL(currentUrl).protocol ? currentUrl : `http://${currentUrl}`; 
        const response = await fetch(currentUrl);
        if(response.status > 399){
            throw new Error("Error in fetch with status code ", response.status, " on page ", currentUrl);
        }
        return await response.text();
}



await getAllURLsFromHTML(await fetchHTMLBody(process.argv[2]), normalizedUrl, foundURLs);


console.log([...foundURLs.keys()]);