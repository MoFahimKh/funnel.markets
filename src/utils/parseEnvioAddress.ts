export default (address: string) => {
    if(!address) return address;
    if (!address.includes("999-")) return address;
    return address.slice(4);

}
