// A fact's address: a few names joined by slashes. A slash inside a name is kept out of the way.

const encode = (part: string) => part.replace(/%/g, "%25").replace(/\//g, "%2F");
const decode = (part: string) => part.replace(/%2F/g, "/").replace(/%25/g, "%");
export const addr = (...list: string[]) => list.map(encode).join("/");
export const parts = (address: string) => address.split("/").map(decode);
