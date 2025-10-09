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