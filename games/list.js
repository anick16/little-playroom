/* ===== The game shelf =====
   This is the ONLY shared file you edit to add or remove a game.
   play/index.html loads the scripts from here and sw.js saves the same files for offline play.

   id       folder name inside games/, and the id used in Playroom.register()
   scripts  files to load, in order (default: ['game.js'])
   offline  extra files the game needs offline, e.g. its own page or pictures

   After any change, also bump C in sw.js. */
(function(root){
'use strict';

const Playroom = root.Playroom = root.Playroom || {};

const LIST = [
 { id: 'little-kitchen' },
 { id: 'pet-care' },
 { id: 'dress-up' },
 { id: 'little-house', offline: ['', 'index.html', 'icon.png', 'manifest.webmanifest'] },
 { id: 'shape-sorter' },
 { id: 'space-explorer', scripts: ['data.js', 'art.js', 'scenes.js', 'builder.js', 'passport.js', 'game.js'] },
 { id: 'ocean-dive', scripts: ['data.js', 'art.js', 'dive.js', 'aquarium.js', 'book.js', 'game.js'] },
 { id: 'bunny-hop', scripts: ['data.js', 'art.js', 'game.js'] },
 { id: 'build-and-zoom', scripts: ['data.js', 'art.js', 'game.js'] },
 { id: 'number-train' },
 { id: 'lily-pad-hop' },
 { id: 'playroom-clock' }
];

const paths = (game, files) => files.map(f => `games/${game.id}/${f}`);
const flat = lists => [].concat.apply([], lists);

Playroom.gameList = LIST;
Playroom.gameScripts = () => flat(LIST.map(g => paths(g, g.scripts || ['game.js'])));
Playroom.gameFiles = () => flat(LIST.map(g => paths(g, (g.scripts || ['game.js']).concat(g.offline || []))));
})(typeof window !== 'undefined' ? window : self);
