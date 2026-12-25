export function redirectFixture(target:string):Promise<{origin:string; close():void}>
export function offlineFixture():Promise<{origin:string; close():Promise<void>}>
