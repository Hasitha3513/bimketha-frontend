export function redirectFixture(target:string):Promise<{origin:string; close():void}>
export function offlineFixture():Promise<{origin:string; upgrade():void; close():Promise<void>}>
