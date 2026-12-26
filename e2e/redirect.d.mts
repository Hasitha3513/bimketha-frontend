export function redirectFixture(target:string):Promise<{origin:string; close():void}>
export function offlineFixture():Promise<{origin:string; packs:{worker:number,page:number}; interrupt(value:boolean):void; upgrade():void; close():Promise<void>}>
