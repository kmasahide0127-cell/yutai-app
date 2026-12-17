// ts-loader.mjs を登録する。module.register は Node 20.6+ / 22+ で利用可能で、
// CI の Node 20 でも本番ビルドの新しい Node でも同じ経路で動く。
import { register } from "node:module";

register("./ts-loader.mjs", import.meta.url);
