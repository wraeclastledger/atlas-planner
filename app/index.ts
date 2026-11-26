/// <reference lib="dom" />
/// <reference lib="dom.iterable" />

import { App } from "./app";
import { atlasVersions } from "./atlasVersions";

window.onload = async () => {
    const query = App.decodeURLParams(window.location.search);

    const versionsJson: IVersions = { versions: atlasVersions };

    if (versionsJson.versions.indexOf(query['v']) === -1) {
        query['v'] = versionsJson.versions[versionsJson.versions.length - 1];
    }

    if (!query['c']) {
        query['c'] = '';
    }

    App.ChangeSkillTreeVersion(query['v'], query['c'], window.location.hash);
    new App().launch(query['v'], query['c'], versionsJson);
};
