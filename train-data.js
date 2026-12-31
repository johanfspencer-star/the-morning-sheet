/* Training Hub data: skill trees, exercises and stick-figure poses. No personal data in here. */
(function () {
  var TR = window.TR = {};

  /* ---------- trees ---------- */
  TR.trees = [
    { id: 'push', name: 'Push', col: '#e5384f', blurb: 'Chest, shoulders and triceps, on the floor.' },
    { id: 'dip', name: 'Dips', col: '#f08a2c', blurb: 'Bench dips at home, then full dips on the gym bars.' },
    { id: 'pull', name: 'Pull', col: '#3fa2f6', blurb: 'Gym bar work. Pull-ups and beyond.' },
    { id: 'row', name: 'Row', col: '#6c8cff', blurb: 'Pulling at home. Needs a sturdy table or low bar.' },
    { id: 'legs', name: 'Legs', col: '#3ccf8e', blurb: 'Squats, lunges and the road to a pistol.' },
    { id: 'hinge', name: 'Hinge', col: '#b4d33f', blurb: 'Glutes and hamstrings.' },
    { id: 'core', name: 'Core', col: '#c56cf0', blurb: 'From dead bugs to hanging leg raises.' },
    { id: 'ptt', name: 'Parallettes', col: '#e0a86a', blurb: 'Skills on low parallettes: the L-sit on the left, balance and planche on the right.' },
    { id: 'hs', name: 'Handstand', col: '#ffcc33', blurb: 'Balance, wall work and handstand push-ups.' },
    { id: 'mob', name: 'Mobility', col: '#2ec4b6', blurb: 'Hips, shoulders and spine. Each step is a simple test you can retake, so you can see yourself loosening up.' },
    { id: 'power', name: 'Power', col: '#ff5d8f', blurb: 'Jumps and hops for springy legs and a higher heart rate. Land softly and stop when it gets sloppy.' },
    { id: 'flow', name: 'Floor flow', col: '#8e7cc3', blurb: 'Crawling, crab moves and the crow. Fun, gentle on tired muscles, and great for shoulders and wrists.' },
    { id: 'grip', name: 'Carry and grip', col: '#d4a017', blurb: 'Hangs, carries and holds at the gym. A stronger grip helps every pull.' },
    { id: 'flex', name: 'Stretch', col: '#00a99d', blurb: 'Stretches for the hamstrings, wrists and shoulders that hold back pikes and planche work. Each step is a simple test you can retake. Ease in, never force it, and stop at a strong stretch, not pain.' },
    { id: 'kit', name: 'Weights', col: '#ff7a59', blurb: 'Gym dumbbells and kettlebells. Pick a weight where the last reps are hard, and go heavier when the target feels easy.' }
  ];

  /* ---------- nodes: n(id, tree, name, kind, target, prereqs, col, row, poses, what, cues, flags) ---------- */
  var N = TR.nodes = [];
  function n(id, tree, name, kind, tgt, pre, col, row, poses, what, cues, fl) {
    N.push({ id: id, tree: tree, name: name, kind: kind, tgt: tgt, pre: pre, c: col, r: row, poses: poses, what: what, cues: cues, gym: !!(fl && fl.gym), each: !!(fl && fl.each), kit: (fl && fl.kit) || '', hint: (fl && fl.hint) || '' });
  }

  /* PUSH */
  n('p1', 'push', 'Wall push-up', 'reps', 15, [], 1, 0, ['wallUp', 'wallDown'], 'A push-up standing up, hands on a wall. The gentlest way in.', ['Hands on the wall at chest height, a bit wider than your shoulders', 'Body one straight line from head to heels', 'Lower your chest to the wall, elbows about 45 degrees from your body']);
  n('p2', 'push', 'Incline push-up', 'reps', 12, ['p1'], 1, 1, ['inclUp', 'inclDown'], 'Push-up with your hands raised on a sofa arm, bench or sturdy table. The lower the hands, the harder it gets.', ['Hands on something solid, shoulder width', 'Squeeze your bum and tummy so you stay one straight plank', 'Chest touches the edge, then push all the way up'], { kit: 'Bench, sofa or sturdy table' });
  n('p3', 'push', 'Push-up', 'reps', 8, ['p2'], 1, 2, ['plankHigh', 'pushDown'], 'The classic, on the floor.', ['Hands under shoulders, fingers spread', 'Straight line from head to heels, no sagging hips', 'Chest to a fist from the floor, then fully straighten your arms', 'Too hard? Go back one step and build reps there']);
  n('p4', 'push', 'Parallette push-up', 'reps', 8, ['p3'], 0, 3, ['plankHigh', 'pttDown'], 'Push-up with your hands on the parallettes, so your chest can drop below your hands.', ['Grip the bars with your wrists straight', 'Go deeper than a floor push-up, chest level with the bars', 'Elbows stay tucked'], { kit: 'Parallettes' });
  n('p5', 'push', 'Diamond push-up', 'reps', 8, ['p3'], 2, 3, ['plankHigh', 'pushDown'], 'Hands close together under your chest, forming a diamond with your thumbs and fingers. Hits the triceps.', ['Thumbs and index fingers touch to make a diamond', 'Elbows brush your ribs on the way down', 'Drop to your knees to finish a set if you must, but note it']);
  n('p6', 'push', 'Pseudo planche push-up', 'reps', 6, ['p4'], 0, 4, ['plankHigh', 'pseudoPl'], 'Push-up with your hands near your hips and your weight leaning forward over them. The first real step towards the planche.', ['Hands by your lower ribs, fingers turned out slightly', 'Lean your shoulders well forward of your hands', 'Keep your arms close to your body going down'], { kit: 'Parallettes (floor works too)' });
  n('p7', 'push', 'Archer push-up', 'reps', 6, ['p5'], 2, 4, ['plankHigh', 'pushDown'], 'Wide push-up. You lower over one arm while the other stays straight out to the side. Steps towards one-arm push-ups.', ['Hands wide, more than double shoulder width', 'Lower towards one hand, the other arm stays straight', 'Count a rep as one on each side']);
  n('p8', 'ptt', 'Planche lean', 'hold', 15, [], 2, 0, ['plankHigh', 'plLean'], 'Holding a plank with your shoulders far past your hands. It trains the straight-arm strength that planche needs.', ['Straight arms, shoulders pushed forward', 'Rounded upper back, bum tucked', 'Lean as far as you can hold without losing the plank'], { kit: 'Parallettes (floor works too)' });
  n('p9', 'ptt', 'Tuck planche', 'hold', 10, ['p8', 'q6'], 2, 2, ['plLean', 'tuckPl'], 'Both feet off the ground, knees tucked in, arms straight. Your hips are higher than your shoulders.', ['Lean far forward, then lift your feet one at a time', 'Round your back and press the floor away', 'Knees pulled tight to your chest'], { kit: 'Parallettes' });

  /* PARALLETTES (low ones) */
  n('q1', 'ptt', 'Foot-supported hold', 'hold', 20, [], 1, 0, ['footSup'], 'Holding yourself up on the bars with your heels resting on the floor. The first step to the L-sit.', ['Arms locked, push your shoulders down away from your ears', 'Lift your bum off the floor, legs straight out', 'Heels stay lightly on the ground', 'Too hard? Bend your knees and put your feet flat'], { kit: 'Parallettes' });
  n('q2', 'ptt', 'One-foot hold', 'hold', 15, ['q1'], 0, 1, ['footSup', 'oneFoot'], 'The same hold with one foot lifted off the floor. Swap legs.', ['Get solid on both heels first', 'Lift one straight leg a few inches', 'Keep your shoulders pushed down', 'Do the same on the other leg'], { each: true, kit: 'Parallettes' });
  n('q6', 'ptt', 'Frog stand', 'hold', 15, [], 1, 1, ['frog'], 'Knees resting on the backs of your arms, feet off the floor. Where balancing on your hands starts.', ['Grip the bars, bend your elbows a bit', 'Rest your knees against the backs of your upper arms', 'Look slightly forward and tip until your feet go light', 'Put a cushion in front of your face while you learn'], { kit: 'Parallettes and a cushion' });
  n('q7', 'ptt', 'Elbow lever', 'hold', 10, ['q6'], 1, 3, ['elbowLever'], 'Your body held flat, balanced on your elbows tucked into your stomach. Looks far harder than it is.', ['Elbows in just inside your hip bones', 'Lean forward until your feet lift', 'Squeeze your bum and legs so you stay flat', 'Put a cushion in front of your face while you learn'], { kit: 'Parallettes and a cushion' });

  /* DIPS */
  n('d1', 'dip', 'Bench dip', 'reps', 10, [], 1, 0, ['benchDipUp', 'benchDipDown'], 'Hands on a bench behind you, lower and press. A gentle way into dipping.', ['Hands on the edge of a bench, hips just off it', 'Elbows point straight back, not out', 'Go down until your arms are at about 90 degrees'], { kit: 'Bench or sturdy chair' });
  n('d2', 'dip', 'Dip bar support hold', 'hold', 20, ['d1'], 1, 1, ['supportHold'], 'Holding yourself up on the dip bars with straight arms. The base of every dip and L-sit.', ['Push down through your hands and lift tall out of your shoulders', 'Arms locked, shoulders away from your ears', 'Legs together, toes pointed, feet off the floor'], { gym: true, kit: 'Dip bars' });
  n('d3', 'dip', 'Negative dip', 'reps', 5, ['d2'], 1, 2, ['supportHold', 'dipDown'], 'Lower yourself slowly from the top of a dip, about 3 to 4 seconds down, then step up and repeat.', ['Start in the support hold', 'Count three or four seconds going down', 'Step or hop back up, no need to press'], { gym: true, kit: 'Dip bars' });
  n('d4', 'dip', 'Dip bar dip', 'reps', 8, ['d3'], 1, 3, ['supportHold', 'dipDown'], 'A full dip on the dip bars: down to 90 degrees, then press back up.', ['Lean slightly forward, elbows pointing back', 'Chest up, shoulders stay down', 'Press to full lockout every rep'], { gym: true, kit: 'Dip bars' });
  n('d5', 'dip', 'Weighted dip', 'reps', 8, ['d4'], 1, 4, ['supportHold', 'dipDown'], 'Dips with a backpack of books or a plate held between your ankles for extra load.', ['Add weight a little at a time', 'Same form as a bodyweight dip', 'Stop a set if your form goes'], { gym: true, kit: 'Dip bars' });

  /* PULL (gym) */
  n('u1', 'pull', 'Dead hang', 'hold', 30, [], 1, 0, ['pullHang'], 'Just hanging from the bar. It builds grip and shoulder health.', ['Overhand grip, a little wider than your shoulders', 'Let your body hang, then pull your shoulders down slightly', 'Breathe, and build up to 30 seconds'], { gym: true, kit: 'Pull-up bar' });
  n('u2', 'pull', 'Scapular pull-up', 'reps', 8, ['u1'], 1, 1, ['pullHang', 'scap'], 'Arms stay straight. You pull your shoulder blades down to lift your body an inch or two.', ['Straight arms the whole time', 'Pull your shoulders away from your ears, then relax', 'Small movement, slow and controlled'], { gym: true, kit: 'Pull-up bar' });
  n('u3', 'pull', 'Negative pull-up', 'reps', 5, ['u2'], 1, 2, ['pullTop', 'pullHang'], 'Start with your chin above the bar and lower yourself as slowly as you can, about 4 seconds.', ['Jump or step up to the top position', 'Fight gravity all the way down', 'Reach a full dead hang before you finish'], { gym: true, kit: 'Pull-up bar' });
  n('u4', 'pull', 'Pull-up', 'reps', 8, ['u3'], 1, 3, ['pullHang', 'pullTop'], 'Overhand grip, chin over the bar from a dead hang.', ['Start from a full hang, shoulders down', 'Drive your elbows to your hips', 'Chin clears the bar, then lower under control', 'No kipping or swinging'], { gym: true, kit: 'Pull-up bar' });
  n('u5', 'pull', 'Chest-to-bar pull-up', 'reps', 5, ['u4'], 0, 4, ['pullHang', 'chestBar'], 'A higher pull-up where your chest, not your chin, touches the bar.', ['Lean back slightly and pull the bar to your lower chest', 'Squeeze your shoulder blades together at the top', 'Control the way down'], { gym: true, kit: 'Pull-up bar' });
  n('u6', 'pull', 'Archer pull-up', 'reps', 5, ['u4'], 2, 4, ['pullHang', 'pullTop'], 'Pull up towards one hand while the other arm stays straight along the bar. Steps towards one-arm pull-ups.', ['Wide grip', 'Pull to one side, other arm straight', 'Alternate sides, count each side as a rep'], { gym: true, each: true, kit: 'Pull-up bar' });
  n('u7', 'pull', 'Explosive pull-up', 'reps', 5, ['u5'], 0, 5, ['pullHang', 'explosive'], 'Pull as fast as you can so your hands leave the bar or your chest goes well above it. Builds power for the muscle-up.', ['Pull hard and fast', 'Aim for chest or belly to the bar', 'Land softly back in a hang'], { gym: true, kit: 'Pull-up bar' });
  n('u8', 'pull', 'Muscle-up', 'reps', 3, ['u7'], 0, 6, ['pullTop', 'muscleUp'], 'Pull over the bar and press up until you are on top of it, arms straight.', ['False grip helps: wrists over the bar', 'Pull to the bar low on your belly, lean over', 'Press out like a dip'], { gym: true, kit: 'Pull-up bar' });
  n('u9', 'pull', 'One-arm negative', 'reps', 3, ['u6'], 2, 5, ['pullTop', 'pullHang'], 'Lower slowly on one arm only, from the top to a hang. A long road, but it is the real lead-in to the one-arm pull-up.', ['Use your other hand to help get to the top', 'Lower with one arm, 5 seconds or more', 'Do both sides'], { gym: true, each: true, kit: 'Pull-up bar' });

  /* ROW (home) */
  n('r1', 'row', 'Superman hold', 'hold', 20, [], 1, 0, ['superman'], 'Lying on your front with arms and legs lifted. Wakes up your back.', ['Reach long through fingers and toes', 'Lift your chest, look at the floor', 'Squeeze your bum and the back of your shoulders']);
  n('r2', 'row', 'Table row', 'reps', 8, ['r1'], 1, 1, ['tableRow'], 'Lie under a very sturdy table and pull your chest to the edge. Check it can take your weight first.', ['Test the table by loading it slowly', 'Body straight, knees bent', 'Pull your chest to the table edge, elbows back'], { kit: 'Very sturdy table or low bar' });
  n('r3', 'row', 'Inverted row', 'reps', 8, ['r2'], 1, 2, ['rowUnder', 'rowTop'], 'The same pull with your legs straight. Gets harder the lower the bar.', ['Body in one straight line', 'Pull your chest to the bar', 'Lower with control'], { kit: 'Low bar or rings' });
  n('r4', 'row', 'Feet-up inverted row', 'reps', 8, ['r3'], 1, 3, ['rowUnder', 'rowTop'], 'Inverted row with your feet on a box or chair. A step closer to a pull-up.', ['Feet on something stable, body horizontal', 'Pull your chest to the bar', 'Keep the plank, no hip sag'], { kit: 'Low bar or rings and a box' });

  /* LEGS */
  n('l1', 'legs', 'Bodyweight squat', 'reps', 15, [], 1, 0, ['squatUp', 'squatDown'], 'Sit down and stand up, feet shoulder width.', ['Feet shoulder width, toes slightly out', 'Knees track over your toes', 'Hips below knee height if you can, then stand fully']);
  n('l2', 'legs', 'Split squat', 'reps', 10, ['l1'], 1, 1, ['splitUp', 'splitDown'], 'One foot forward, one back, straight up and down. Done on each leg.', ['Long stance, back heel up', 'Drop your back knee towards the floor', 'Front heel stays down'], { each: true });
  n('l3', 'legs', 'Bulgarian split squat', 'reps', 8, ['l2'], 0, 2, ['bulgUp', 'bulgDown'], 'Split squat with your back foot raised on a bench or sofa.', ['Back foot laces down on the bench', 'Front foot far enough forward that your shin stays upright', 'Drive up through your front heel'], { each: true, kit: 'Bench or sofa' });
  n('l4', 'legs', 'Skater squat', 'reps', 6, ['l2'], 2, 2, ['skater'], 'A single-leg squat with the other leg swinging behind you.', ['Reach your back leg behind you', 'Lower slowly until your back knee taps a cushion', 'Stand tall without bouncing'], { each: true });
  n('l5', 'legs', 'Box pistol squat', 'reps', 5, ['l3'], 0, 3, ['pistolDown', 'pistolUp'], 'A one-legged squat down to a box or chair, then standing back up.', ['Pick a box low enough that it is a challenge', 'Free leg straight out in front', 'Lower slowly, touch, stand'], { each: true, kit: 'Box or chair' });
  n('l6', 'legs', 'Pistol squat', 'reps', 5, ['l5'], 0, 4, ['pistolDown', 'pistolUp'], 'A full one-legged squat to the floor and back up.', ['Heel stays flat', 'Arms forward for balance', 'Free leg straight and off the ground'], { each: true });
  n('l7', 'legs', 'Shrimp squat', 'reps', 5, ['l4'], 2, 3, ['skater'], 'Single-leg squat with the back foot held behind you, knee touching down.', ['Hold your back foot with your hand', 'Back knee taps down just behind your front heel', 'Stand without pushing off your back leg'], { each: true });

  /* HINGE */
  n('h1', 'hinge', 'Glute bridge', 'reps', 15, [], 1, 0, ['bridgeDown', 'bridgeUp'], 'Lying on your back, push your hips up.', ['Feet flat, knees bent', 'Squeeze your bum at the top', 'A straight line from shoulders to knees']);
  n('h2', 'hinge', 'Single-leg bridge', 'reps', 10, ['h1'], 1, 1, ['bridgeDown', 'slBridge'], 'Glute bridge with one leg held up.', ['Keep your hips level', 'Drive through the heel', 'Do both sides'], { each: true });
  n('h3', 'hinge', 'Single-leg RDL', 'reps', 8, ['h2'], 1, 2, ['rdlUp', 'rdlDown'], 'Standing on one leg, tip forward from the hips while the other leg goes back.', ['Soft knee on your standing leg', 'Back flat, hips square', 'Reach towards the floor, then stand'], { each: true });
  n('h4', 'hinge', 'Nordic curl negative', 'reps', 5, ['h3'], 1, 3, ['nordicUp', 'nordicDown'], 'Kneeling with your ankles anchored, lower your body forwards slowly. Strong for hamstrings.', ['Anchor your heels under a sofa or have someone hold them', 'Keep your hips straight and lower as slowly as you can', 'Catch yourself with your hands at the bottom'], { kit: 'Sofa or a partner' });

  /* CORE */
  n('c1', 'core', 'Dead bug', 'reps', 10, [], 1, 0, ['deadBug'], 'Lying on your back, arms up and knees over hips. Lower opposite arm and leg slowly.', ['Lower back pressed to the floor', 'Move opposite arm and leg together', 'Slow beats fast'], { each: true });
  n('c2', 'core', 'Plank', 'hold', 30, ['c1'], 1, 1, ['plankF'], 'On your forearms with a straight body.', ['Elbows under shoulders', 'Squeeze your bum and tummy', 'No sagging or piking']);
  n('c3', 'core', 'Hollow body hold', 'hold', 20, ['c2'], 1, 2, ['hollow'], 'On your back, lower back glued to the floor, shoulders and legs lifted.', ['Press your lower back into the floor', 'Arms overhead, legs straight, toes pointed', 'If your back lifts, bend the knees or raise your legs']);
  n('c4', 'core', 'Hanging knee raise', 'reps', 8, ['c3'], 2, 3, ['hangKnee'], 'Hanging from the bar, lift your knees to your chest.', ['Start from a dead hang', 'Tilt your pelvis up and curl your knees', 'Lower without swinging'], { gym: true, kit: 'Pull-up bar' });
  n('c5', 'ptt', 'Tuck L-sit', 'hold', 15, ['q2'], 0, 2, ['footSup', 'lTuck'], 'On parallettes with straight arms and your knees tucked up with feet off the floor.', ['Push the bars down and lift your shoulders up', 'Knees to chest, shoulders over hands', 'Keep your legs off the floor'], { kit: 'Parallettes or dip bars' });
  n('c6', 'ptt', 'One-leg L-sit', 'hold', 15, ['c5'], 0, 3, ['footSup', 'lOne'], 'Like the tuck L-sit but with one leg straight out in front.', ['Straighten one leg, hold, then swap', 'Keep the straight leg level with your hips', 'Tall chest, arms locked'], { each: true, kit: 'Parallettes or dip bars' });
  n('c7', 'ptt', 'L-sit', 'hold', 20, ['c6'], 0, 4, ['footSup', 'lSit'], 'Support on the bars with both legs straight out in front, level with your hips.', ['Push the bars down hard', 'Legs together, toes pointed, locked knees', 'Do not let your shoulders sink'], { kit: 'Parallettes or dip bars' });
  n('c8', 'ptt', 'V-sit', 'hold', 10, ['c7'], 0, 5, ['lSit', 'vSit'], 'An L-sit with your legs lifted above hip height.', ['Lean back slightly to balance', 'Lift your legs by pressing your hips back', 'Short holds, lots of tries'], { kit: 'Parallettes or dip bars' });
  n('c9', 'core', 'Hanging leg raise', 'reps', 6, ['c4'], 2, 4, ['hangKnee', 'hangLeg'], 'Hanging with straight legs, lift them until they are level with your hips.', ['Keep your legs straight', 'Slow, no swing', 'Pause at the top'], { gym: true, kit: 'Pull-up bar' });
  n('c10', 'core', 'Toes to bar', 'reps', 5, ['c9'], 2, 5, ['hangLeg', 'toesBar'], 'Straight legs lifted until your toes touch the bar.', ['Pull the bar down as you lift', 'Keep your legs straight', 'Control the lowering'], { gym: true, kit: 'Pull-up bar' });

  /* HANDSTAND */
  n('s1', 'hs', 'Pike hold', 'hold', 30, [], 1, 0, ['pikeHold'], 'Hips high, hands and feet on the floor in an upside-down V. The shape of the first handstand.', ['Hands shoulder width, fingers spread', 'Push the floor away, lift your hips', 'Straight arms and straight back']);
  n('s2', 'hs', 'Wall plank', 'hold', 30, ['s1'], 1, 1, ['wallPlank'], 'Feet on a wall, hands on the floor and your body in a straight line.', ['Feet on the wall, hands under your shoulders', 'Tight body, straight line', 'Walk your hands closer to the wall over time'], { kit: 'A wall' });
  n('s3', 'hs', 'Chest-to-wall handstand', 'hold', 30, ['s2'], 1, 2, ['c2w'], 'Walk your feet up a wall until your chest faces the wall and you are almost upright.', ['Walk your hands in as you walk your feet up', 'Push the floor away, ears between your arms', 'Come down the same way'], { kit: 'A wall' });
  n('s4', 'hs', 'Kick-up to the wall', 'reps', 5, ['s3'], 1, 3, ['kickUp'], 'Face the floor, kick one leg up so your heels land on the wall, and step back down.', ['Mark where your hands go, about a hand length from the wall', 'Kick with a straight leg, not a bent one', 'Return one leg at a time'], { kit: 'A wall' });
  n('s5', 'hs', 'Back-to-wall handstand', 'hold', 30, ['s4'], 1, 4, ['b2w'], 'A full handstand with your heels resting on the wall.', ['Strong straight arms', 'Open your shoulders, point your toes', 'Body stacked and slightly hollow'], { kit: 'A wall' });
  n('s6', 'hs', 'Freestanding kick-up', 'hold', 5, ['s5'], 1, 5, ['kickUp', 'freeHS'], 'Away from the wall, kick up and balance for a few seconds. Practice with a clear space.', ['Look between your hands', 'Fix balance with your fingertips', 'Learn to bail out safely: cartwheel out'], { hint: 'Count your best hold in seconds', kit: 'Clear space or a mat' });
  n('s7', 'hs', 'Freestanding handstand', 'hold', 10, ['s6'], 1, 6, ['freeHS'], 'A balanced handstand with no wall.', ['Tight body, straight line', 'Press through the shoulders', 'Control balance with your fingers'], { kit: 'Clear space' });
  n('s8', 'hs', 'Pike push-up', 'reps', 8, ['s3'], 0, 3, ['pikeHold', 'pikePush'], 'From the pike position, lower your head towards the floor and press back up.', ['Hips high the whole time', 'Head goes forward and down between your hands', 'Elbows track back']);
  n('s9', 'hs', 'Elevated pike push-up', 'reps', 8, ['s8'], 0, 4, ['pikeElev', 'pikePush'], 'Pike push-up with your feet up on a box or sofa so more of your weight is on your shoulders.', ['Feet on a stable box', 'More vertical torso', 'Head to the floor'], { kit: 'Box or sofa' });
  n('s10', 'hs', 'Wall handstand push-up negative', 'reps', 5, ['s9', 's5'], 0, 5, ['b2w', 'hspuDown'], 'In a wall handstand, lower slowly until your head touches the floor, then kick or step down.', ['Control the descent over 3 to 4 seconds', 'Use a folded mat under your head', 'Keep your core tight'], { kit: 'Wall and a mat' });
  n('s11', 'hs', 'Wall handstand push-up', 'reps', 5, ['s10'], 0, 6, ['hspuDown', 'b2w'], 'A full handstand push-up against the wall.', ['Head to a mat, press to lockout', 'Keep your belly tight', 'Go slowly'], { kit: 'Wall and a mat' });

  /* MOBILITY (tests you can retake) */
  n('m1', 'mob', 'Deep squat hold', 'hold', 30, [], 1, 0, ['squatDown'], 'Sitting all the way down in a squat and staying there. The best everyday test of hips and ankles.', ['Feet about shoulder width, toes turned out a little', 'Sink until your hips are below your knees', 'Hold a door frame or post at first if you need to', 'Press your knees out with your elbows and keep your chest tall'], { hint: 'Heels on the floor if you can' });
  n('m2', 'mob', 'Thoracic rotation', 'reps', 8, [], 0, 0, ['thorDown', 'thorUp'], 'On hands and knees with one hand behind your head, turn your chest up to the ceiling and back. Frees up the upper back, which you need for overhead work.', ['Hands under shoulders, knees under hips', 'Hand behind your head, elbow turns up to the ceiling', 'Move from your upper back, hips stay still', 'Follow your elbow with your eyes'], { each: true });
  n('m3', 'mob', 'Wall angel', 'reps', 10, [], 2, 0, ['wallAngelDown', 'wallAngelUp'], 'Back against a wall, slide your arms up and down like a snow angel. Shows how well your shoulders and upper back open.', ['Heels a few inches from the wall, back flat against it', 'Keep your lower back, head and hands on the wall', 'Slide your arms up as far as you can without arching', 'Slow, about 3 seconds up and 3 down'], { kit: 'A wall' });
  n('m5', 'mob', 'Standing forward fold', 'hold', 30, ['m2'], 0, 1, ['foldHang'], 'Folding forward from the hips and letting your arms hang, working towards palms flat on the floor. Opens hamstrings and the back.', ['Soft knees to begin with, straighten them as you loosen', 'Fold from your hips, not by rounding your back', 'Let your head and arms hang heavy', 'No bouncing, just breathe'], { hint: 'Hold the lowest position you can relax in' });
  n('m4', 'mob', '90/90 hip switch', 'reps', 8, ['m1'], 1, 1, ['hipA', 'hipB'], 'Sitting with both knees bent at right angles, rotate your hips to flip the knees from one side to the other. Wakes up hip rotation.', ['Sit tall, hands on the floor behind you if you need to', 'Both shins roughly at right angles to your thighs', 'Lift and turn your knees across, do not drag them', 'One flip each way is one rep'], { each: false });
  n('m6', 'mob', 'Active hang', 'hold', 30, ['m3'], 2, 1, ['pullHang', 'scap'], 'Hanging from a bar with your shoulders pulled down, then letting them stretch open. Lengthens your lats and opens the shoulders for pull-ups and handstands.', ['Overhand grip, a bit wider than your shoulders', 'Hang, then pull your shoulder blades down away from your ears', 'Relax into a full hang, then repeat', 'Keep breathing and keep your ribs down'], { gym: true, kit: 'Pull-up bar' });
  n('m8', 'mob', 'Bridge hold', 'hold', 20, ['m5'], 0, 2, ['bridgeDeep'], 'Pushing up from the floor into an arch, hands by your ears. A big test for shoulders, spine and hips together. Start from the glute bridge feel and take your time.', ['Feet flat, hands by your ears with fingers towards your shoulders', 'Press up through your hands and feet at the same time', 'Straighten your arms as far as you can without pain', 'Come down slowly, and skip this one if your wrists or back complain'], { hint: 'Stop if anything pinches' });
  n('m7', 'mob', 'Cossack squat', 'reps', 6, ['m4'], 1, 2, ['squatUp', 'cossack'], 'A wide side lunge where you sink onto one bent leg while the other stays straight. Great for the hips and inner thighs.', ['Feet wide, toes turned out a little', 'Shift your weight onto one leg and sit back and down', 'The other leg stays straight with the toes up', 'Hold the bottom for a second, then switch sides'], { each: true });

  /* WEIGHTS (gym) */
  n('k1', 'kit', 'Goblet squat', 'reps', 10, [], 0, 0, ['squatUp', 'squatDown'], 'Hold a dumbbell or kettlebell against your chest and squat. The weight helps you sit deep with an upright back.', ['Hold the weight tight to your chest', 'Elbows point down and drop between your knees', 'Chest tall, heels flat', 'Choose a weight where the last 2 reps are hard'], { gym: true, kit: 'Dumbbell or kettlebell' });
  n('k2', 'kit', 'Dumbbell row', 'reps', 10, [], 1, 0, ['dbRowDown', 'dbRowUp'], 'Bent over with one hand on the bench, pull a dumbbell up to your hip. Builds the back that pulls you through pull-ups.', ['One hand and one knee on the bench, back flat', 'Pull the dumbbell to your hip, not your shoulder', 'Elbow brushes your side', 'Lower slowly until your arm is straight'], { gym: true, each: true, kit: 'Bench and dumbbell' });
  n('k3', 'kit', 'Dumbbell shoulder press', 'reps', 8, [], 2, 0, ['dbPressDown', 'dbPressUp'], 'Standing, press two dumbbells from your shoulders to overhead. A friendly step towards handstand push-ups.', ['Dumbbells at your shoulders, palms facing forward', 'Squeeze your bum and keep your ribs down', 'Press straight up, biceps by your ears', 'Lower under control'], { gym: true, kit: 'Dumbbells' });
  n('k4', 'kit', 'Kettlebell swing', 'reps', 15, ['k1'], 0, 1, ['swingDown', 'swingUp'], 'Swing a kettlebell from between your legs to chest height by snapping your hips. A hinge, not a squat or a lift with the arms.', ['Push your hips back and let the bell go between your legs', 'Snap your hips forward hard, arms just guide the bell', 'The bell floats to chest height', 'Stand tall at the top, no leaning back'], { gym: true, kit: 'Kettlebell' });
  n('k5', 'kit', 'Suitcase carry', 'hold', 30, ['k2'], 1, 1, ['carry'], 'Walk holding one heavy weight at your side, staying tall. Trains your core and grip to stop you tipping over.', ['One dumbbell or kettlebell at your side', 'Stand tall, ribs over hips, do not lean', 'Walk slowly for the time, then switch hands', 'Time each side'], { gym: true, each: true, kit: 'Dumbbell or kettlebell' });
  n('k6', 'kit', 'Turkish get-up', 'reps', 3, ['k4', 'k5'], 1, 2, ['tguLie', 'dbPressUp'], 'From lying down to standing while holding a weight overhead, in slow stages. Strength and mobility in one move. Learn it with no weight, then a light one.', ['Eyes on the weight the whole time', 'Roll to your elbow, then your hand, then lift your hips', 'Sweep your leg through and stand up', 'Reverse every step to go back down'], { gym: true, each: true, kit: 'Kettlebell or dumbbell (a shoe works to learn it)' });


  /* ===== ADDED: more moves in the existing trees ===== */
  /* push */
  n('p10', 'push', 'Decline push-up', 'reps', 8, ['p3'], 0, 2, ['declUp'], 'A push-up with your feet up on a bench or step. More of your weight moves onto your shoulders, which is a good step towards handstand work.', ['Feet on a low, stable bench or step', 'Straight line from head to heels', 'Lower your chest to the floor, elbows about 45 degrees from your body', 'Press all the way up'], { kit: 'A bench or step' });
  n('p11', 'push', 'Wide push-up', 'reps', 8, ['p3'], 2, 2, ['plankHigh', 'pushDown'], 'Hands a little wider than your shoulders. More work for your chest and a change for your wrists.', ['Hands about one and a half shoulder widths apart', 'Keep your body in one straight line', 'Elbows turn out a little', 'Full range, chest to the floor']);
  n('p12', 'push', 'Typewriter push-up', 'reps', 5, ['p7'], 2, 5, [], 'Wide push-up where you lower on one side, slide across to the other hand, then press up. Prepares you for one-arm work.', ['Start wide in a push-up', 'Lower towards one hand, keeping the other arm straight', 'Slide across at the bottom, keeping your chest low', 'Press up and swap, one crossing each way is one rep'], { each: false });
  n('p13', 'push', 'Explosive push-up', 'reps', 6, ['p4', 'p5'], 1, 4, ['pushDown', 'plankHigh'], 'Push up so hard your hands leave the floor, then land softly and lower straight into the next rep. Power for your chest and arms.', ['Lower under control, then drive up fast', 'Hands only need to leave the floor by a hair', 'Land with soft elbows', 'Stop the set when the speed drops']);
  n('p14', 'push', 'Clap push-up', 'reps', 5, ['p13'], 1, 5, ['pushDown', 'plankHigh'], 'An explosive push-up with a clap in the air. Do these fresh, at the start of a session.', ['Do this early, never when tired', 'Push through the floor and quickly clap', 'Hands back under your shoulders for a soft landing', 'Stop if your wrists complain']);
  /* pull */
  n('u10', 'pull', 'Chin-up', 'reps', 8, ['u3'], 0, 3, ['pullHang', 'chestBar'], 'A pull-up with your palms facing you. Easier on most people, and works your biceps more.', ['Palms facing you, hands shoulder width', 'Start from a full hang with your shoulders down', 'Chin over the bar, elbows to your ribs', 'Lower slowly for about 3 seconds'], { gym: true, kit: 'Pull-up bar' });
  n('u11', 'pull', 'Wide pull-up', 'reps', 5, ['u4'], 2, 3, ['pullHang', 'pullTop'], 'Hands wider than your shoulders so your lats do more of the work.', ['Hands about a thumb width outside your shoulders', 'Pull your elbows down and out to the sides', 'Chin clearly over the bar', 'Control the way down'], { gym: true, kit: 'Pull-up bar' });
  /* row */
  n('r5', 'row', 'Underhand inverted row', 'reps', 8, ['r2'], 2, 2, ['rowUnder', 'rowTop'], 'An inverted row with your palms facing you. Hits the biceps and the lower lats.', ['Palms towards you, hands shoulder width', 'Body straight from head to heels', 'Pull your chest to the bar or table edge', 'Lower slowly'], { kit: 'Sturdy table or low bar' });
  n('r6', 'row', 'Archer row', 'reps', 5, ['r4'], 1, 4, ['rowUnder', 'rowTop'], 'An inverted row where one arm pulls and the other slides straight out to the side. A big step to one-arm rows.', ['Wide grip on a low bar', 'Pull towards one hand while the other arm stays straight', 'Keep your hips high', 'Alternate sides, one each way is one rep'], { kit: 'Low bar' });
  /* legs */
  n('l8', 'legs', 'Step-up', 'reps', 10, ['l1'], 0, 1, ['stepUpA', 'stepUpB'], 'Step onto a box or bench and stand up fully, then lower slowly. Easy on the knees and great for single-leg strength.', ['Whole foot on the box', 'Drive through the heel of the top foot', 'Do not push off the back foot', 'Lower for 3 seconds'], { each: true, kit: 'Box or bench' });
  n('l9', 'legs', 'Reverse lunge', 'reps', 10, ['l2'], 1, 2, ['splitUp', 'splitDown'], 'Step back into a lunge and stand up again. Kinder on the knees than a forward lunge.', ['Step back far enough that both knees reach about 90 degrees', 'Front heel stays down', 'Keep your chest tall', 'Push through the front foot to stand'], { each: true });
  n('l10', 'legs', 'Single-leg calf raise', 'reps', 15, ['l1'], 2, 1, ['calfDown', 'calfUp'], 'Rise onto the ball of one foot and lower slowly, ideally off the edge of a step. Calves and ankles that last.', ['Hold a wall for balance', 'Rise as high as you can, pause for a second', 'Lower slowly for 3 seconds', 'Heel can drop below the step if you are on one'], { each: true });
  n('l11', 'legs', 'Curtsy lunge', 'reps', 8, ['l9'], 1, 3, ['skater'], 'Step one leg behind and across the other, like a curtsy. Works glutes and the outer hips from a new angle.', ['Step back and across behind your standing leg', 'Hips stay square to the front', 'Front knee tracks over your toes', 'Press back up without pushing off the back foot'], { each: true });
  /* hinge */
  n('h5', 'hinge', 'Superman hold', 'hold', 20, ['h1'], 0, 1, ['superman'], 'Lying face down, lift your arms and legs off the floor at once. Strengthens the whole back of your body.', ['Reach long through fingers and toes', 'Squeeze your bum and lift from your upper back', 'Look at the floor so your neck stays long', 'Breathe, do not hold your breath']);
  n('h6', 'hinge', 'Dumbbell Romanian deadlift', 'reps', 10, ['h1'], 2, 1, ['rdlUp', 'rdlDown'], 'Hold a dumbbell in each hand and hinge at the hips, sliding the weights down your legs. Teaches you to load your hamstrings and glutes.', ['Soft knees, hips go back like closing a car door with your bum', 'Weights stay close to your legs', 'Back flat, chest proud', 'Stand up by squeezing your glutes'], { gym: true, kit: 'Dumbbells' });
  n('h7', 'hinge', 'Hamstring walkout', 'reps', 6, ['h2'], 0, 2, ['bridgeUp', 'bridgeDown'], 'From a glute bridge, walk your heels away and back while keeping your hips up. A hard way to train the hamstrings with no kit.', ['Start in a bridge, hips high', 'Walk your heels out a little at a time', 'Hips stay up, do not sag', 'Walk back in and lower'], {});
  n('h8', 'hinge', 'Kettlebell single-leg deadlift', 'reps', 8, ['h6'], 2, 2, ['rdlUp', 'rdlDown'], 'A single-leg Romanian deadlift with a kettlebell held in the opposite hand. Balance and hamstring strength together.', ['Hold the bell in the hand opposite your standing leg', 'Hips square, back flat', 'Reach the bell towards the floor', 'Squeeze the glute of your standing leg to rise'], { each: true, gym: true, kit: 'Kettlebell' });
  /* core */
  n('c11', 'core', 'Bird dog', 'reps', 8, [], 0, 0, ['birdDog'], 'On hands and knees, reach one arm and the opposite leg out long and hold for a moment. Teaches your core to keep you still while your limbs move.', ['Hands under shoulders, knees under hips', 'Reach long, do not lift higher than your back', 'Imagine a glass of water on your back', 'Opposite arm and leg, swap each rep'], { each: true });
  n('c12', 'core', 'Side plank', 'hold', 20, ['c2'], 0, 2, ['plankF'], 'On one forearm with your body in a straight line sideways. Trains the sides of your core.', ['Elbow under shoulder, stack your feet', 'Lift your hips until your body is straight', 'Top arm up or on your hip', 'Time each side'], { each: true });
  n('c13', 'core', 'Copenhagen plank', 'hold', 15, ['c12'], 0, 3, ['plankF'], 'Side plank with your top leg resting on a bench. The inner thigh does lots of work. Start with the knee on the bench, then the foot.', ['Forearm on the floor, top knee on a bench', 'Lift your hips so you form a line', 'Move to the top foot on the bench when it is easy', 'Time each side'], { each: true, kit: 'A bench' });
  n('c14', 'core', 'Hollow rock', 'reps', 15, ['c3'], 1, 3, ['hollow'], 'Hold a hollow body shape and rock gently back and forth like a boat. Builds the tension you need for handstands and the planche.', ['Lower back pressed into the floor', 'Arms by your ears, legs low and straight', 'Rock as one piece without losing the shape', 'Bend your knees if you lose it']);
  n('c15', 'core', 'Dragon flag negative', 'reps', 4, ['c14'], 1, 4, ['hollow'], 'Lying on a bench holding behind your head, lift your body straight up and lower it slowly as one piece. A big core challenge. Use a bench and hold on tight.', ['Hold the bench behind your head', 'Lift to a shoulder stand with a straight body', 'Lower over 4 or 5 seconds, no bend at the hips', 'Stop short of the bench so your back does not slap down'], { kit: 'A bench to hold on to' });
  n('c16', 'core', 'Mountain climber', 'reps', 20, ['c2'], 2, 1, ['plankHigh'], 'In a high plank, drive your knees towards your chest one after the other. Core and cardio in one.', ['Hands under shoulders, body straight', 'Drive each knee to your chest quickly', 'Hips stay low, no bouncing up', 'Count each knee as one']);
  n('c17', 'core', 'V-up', 'reps', 10, ['c3'], 2, 2, ['hollow', 'vSit'], 'Lying flat, lift your legs and arms together to meet in a V and lower slowly.', ['Reach for your toes', 'Legs stay as straight as you can', 'Lower slowly without letting your feet touch', 'Bend the knees a little if you need to']);
  n('c18', 'core', 'Hanging windshield wipers', 'reps', 6, ['c10'], 2, 6, ['hangLeg'], 'Hanging from a bar, lift your legs and swing them side to side. A tough one for the obliques.', ['Start with straight legs raised to the bar', 'Swing in a controlled arc to one side', 'Do not let your upper body swing', 'One each way is a rep'], { gym: true, kit: 'Pull-up bar' });
  /* mobility */
  n('m9', 'mob', 'Shoulder pass-through', 'reps', 10, ['m6'], 2, 2, [], 'Holding a broom or towel wide, take it over your head and behind you and back. A great test of shoulder range you can retake.', ['Hold a broom or towel as wide as you need to keep arms straight', 'Take it over your head to your lower back, then return', 'Move your hands in a bit each week', 'No pain, slow and steady'], {});
  n('m11', 'mob', 'Seated straddle', 'hold', 30, ['m8'], 0, 3, [], 'Sitting with your legs wide, walk your hands forward. The test is how far your chest gets towards the floor.', ['Sit tall with legs wide and knees pointing up', 'Walk your hands forward keeping your back long', 'Pull your toes towards you', 'Breathe out and relax into it'], {});
  n('m10', 'mob', 'Deep lunge hold', 'hold', 45, ['m7'], 1, 3, ['splitDown'], 'A low lunge with your back knee on the floor, tucking your hips forward. Opens the hip flexors, which get tight from sitting.', ['Back knee on a cushion, front foot flat', 'Tuck your tailbone under and squeeze the back glute', 'Reach the same-side arm up and slightly back', 'Hold, then swap sides'], { each: true });
  n('m12', 'mob', 'Pigeon pose', 'hold', 45, ['m10'], 1, 4, [], 'One shin in front of you and the other leg stretched out behind. Deep stretch for the outer hips and glutes.', ['Front shin roughly across your body, back leg straight', 'Square your hips to the floor', 'Fold forward over your front leg', 'Support yourself with a cushion if needed'], { each: true });

  /* ===== ADDED: kettlebell progression (gym) ===== */
  n('k7', 'kit', 'Kettlebell clean', 'reps', 8, ['k4'], 0, 2, ['swingDown', 'dbPressDown'], 'Swing the kettlebell up and let it land softly in the rack position at your shoulder. The first step to pressing it overhead.', ['Start like a swing, but pull the bell close to your body', 'Keep your elbow tucked, bell lands on your forearm', 'Do not let it crash into your wrist', 'Stand tall in the rack, then lower it back into a hinge'], { each: true, gym: true, kit: 'Kettlebell' });
  n('k8', 'kit', 'Kettlebell press', 'reps', 6, ['k7'], 0, 3, ['dbPressDown', 'dbPressUp'], 'Clean the bell to the rack, then press it straight overhead. A shoulder and core builder, and a great stepping stone for handstand push-ups.', ['Squeeze the handle, ribs down, bum tight', 'Press up past your face and finish with your bicep by your ear', 'Wrist stays straight', 'Lower to the rack under control'], { each: true, gym: true, kit: 'Kettlebell' });
  n('k9', 'kit', 'Kettlebell halo', 'reps', 8, ['k3'], 2, 1, ['carry'], 'Hold a kettlebell upside down by the horns and circle it around your head. Loosens up shoulders and strengthens the upper back.', ['Hold the bell by the horns, upside down against your chest', 'Circle it around your head, staying close', 'Keep your ribs down, do not arch', '8 one way then 8 the other'], { gym: true, kit: 'Kettlebell' });
  n('k10', 'kit', 'Dumbbell floor press', 'reps', 10, ['k3'], 2, 2, ['dbPressDown', 'dbPressUp'], 'Lying on the floor, press two dumbbells up. A safe, simple chest and arm exercise. Your elbows stop at the floor so your shoulders are protected.', ['Lie on your back with knees bent', 'Elbows about 45 degrees from your body', 'Press up until your arms are straight', 'Let your upper arms rest lightly on the floor each rep'], { gym: true, kit: 'Dumbbells' });
  n('k11', 'kit', 'Kettlebell windmill', 'reps', 5, ['k9', 'k6'], 2, 3, [], 'Hold a kettlebell overhead and push your hips out to the side, sliding your other hand down your leg. A superb mobility and shoulder-stability move. Use a light bell.', ['Keep your eyes on the bell the whole time', 'Push the hip on the bell side out to the side', 'Slide the free hand down your leg towards your foot', 'Practice with no weight first'], { each: true, gym: true, kit: 'Light kettlebell' });
  n('k12', 'kit', 'Goblet reverse lunge', 'reps', 8, ['k1'], 1, 3, ['splitUp', 'splitDown'], 'Hold a weight at your chest and step back into a lunge. Builds single-leg strength with an upright chest.', ['Weight tight to your chest', 'Step back, both knees to about 90 degrees', 'Front heel stays down', 'Stand up by pushing through the front foot'], { each: true, gym: true, kit: 'Dumbbell or kettlebell' });

  /* ===== ADDED: Power ===== */
  n('pw1', 'power', 'Squat jump', 'reps', 10, [], 1, 0, ['squatDown', 'jumpUp'], 'Squat down and jump straight up as high as you can, landing softly. The basic power move.', ['Sit back into a quarter squat', 'Swing your arms and jump tall', 'Land softly on the balls of your feet, bend your knees', 'Reset between reps if you feel sloppy']);
  n('pw2', 'power', 'Broad jump', 'reps', 8, ['pw1'], 0, 1, ['squatDown', 'jumpFly'], 'Jump forward as far as you can and stick the landing. Teaches your hips to fire.', ['Swing your arms back, then drive them forward', 'Jump out and up, not just up', 'Land with both feet, soft knees, hold for a second', 'Walk back for the next rep']);
  n('pw3', 'power', 'Tuck jump', 'reps', 8, ['pw1'], 2, 1, ['jumpUp', 'tuckJump'], 'Jump and pull your knees to your chest at the top. Fast, springy and fun.', ['Jump as high as you can', 'Knees up towards your chest at the top', 'Land softly and go again', 'Stop when your landings get loud']);
  n('pw4', 'power', 'Skater hop', 'reps', 10, ['pw1'], 1, 1, ['skater'], 'Hop side to side from one leg to the other like a speed skater. Builds balance and lateral power.', ['Push off one leg, land on the other', 'Sweep your free leg behind you', 'Bend the landing knee and sink', 'Swing your arms across your body'], { each: false });
  n('pw5', 'power', 'Jump lunge', 'reps', 10, ['pw4'], 1, 2, ['splitDown', 'jumpUp'], 'In a lunge, jump and swap legs in the air. Keeps your heart rate high and works your thighs and glutes.', ['Drop into a lunge with a tall chest', 'Jump up and switch your legs in the air', 'Land softly in the opposite lunge', 'Count each landing as one']);
  n('pw6', 'power', 'Burpee', 'reps', 10, ['pw2'], 0, 2, ['squatDown', 'plankHigh', 'jumpUp'], 'Squat, hands to the floor, jump the feet back, push-up, jump in and jump up. A full body conditioning classic.', ['Hands to the floor, jump your feet back to a plank', 'Chest to the floor or a push-up if you want one', 'Jump your feet in and stand with a small jump', 'Keep a steady rhythm']);
  n('pw7', 'power', 'Box jump', 'reps', 8, ['pw2'], 0, 3, ['squatDown', 'jumpUp'], 'Jump up onto a sturdy box or bench and step down. A strong power move, with a small risk if the box is not stable.', ['Use a stable box that cannot slide', 'Swing your arms and jump, land softly with both feet', 'Stand fully tall on top', 'Step down, do not jump down'], { gym: true, kit: 'Sturdy box or bench' });
  n('pw8', 'power', 'Single-leg hop', 'reps', 8, ['pw5'], 1, 3, ['skater'], 'Hop on one leg and stick the landing. Builds tendon strength and balance. Start small.', ['Hop forward a short way on one foot', 'Land soft and stay there for a second', 'Keep your knee over your toes', 'Do both sides'], { each: true });

  /* ===== ADDED: Floor flow ===== */
  n('f1', 'flow', 'Bear hold', 'hold', 20, [], 1, 0, ['bearHold'], 'On hands and toes with your knees hovering just off the floor. Wakes up the shoulders and core, and is the starting point for crawling.', ['Hands under shoulders, knees under hips', 'Lift your knees about two fingers off the floor', 'Back flat, push the floor away', 'Breathe steadily']);
  n('f2', 'flow', 'Bear crawl', 'reps', 10, ['f1'], 1, 1, ['bearHold', 'bearStep'], 'Crawl forward on hands and feet, opposite hand and foot together, with your knees just off the floor.', ['Keep your hips low and level', 'Opposite hand and foot step together', 'Small steps, quiet feet', 'Count each step as one']);
  n('f3', 'flow', 'Crab reach', 'reps', 8, [], 0, 0, ['crabDown', 'crabUp'], 'Sitting on the floor with your hands behind you, lift your hips and reach one arm over your head. Opens the front of the shoulders and hips.', ['Hands behind you, fingers pointing towards your feet', 'Lift your hips up into a table shape', 'Reach one arm over and look at your hand', 'Swap sides each rep'], { each: true });
  n('f4', 'flow', 'Crab walk', 'reps', 10, ['f3'], 0, 1, ['crabUp'], 'Walk forwards and backwards in the crab position, with your hips high. Shoulders, triceps and glutes.', ['Keep your hips up the whole time', 'Small steps, opposite hand and foot together', 'Look forward or up', 'Count each step as one']);
  n('f5', 'flow', 'Lateral bear crawl', 'reps', 10, ['f2'], 1, 2, ['bearStep'], 'Bear crawl sideways, keeping your knees low and your hips steady.', ['Step wide with the leading hand and foot', 'Bring the other hand and foot to meet them', 'Keep your hips level, no wobble', 'Go one direction then the other']);
  n('f6', 'flow', 'Bear to crab flow', 'reps', 6, ['f4', 'f5'], 0, 2, ['bearHold', 'crabUp'], 'Move from the bear position, sweep through to the crab position, and back. Your shoulders, hips and core work together.', ['Start in bear, lift one hand and turn your chest up', 'Land in crab with your hips high', 'Reverse it to come back to bear', 'Alternate the turning side']);
  n('f7', 'flow', 'Frog stand prep', 'hold', 15, [], 2, 0, ['frog'], 'Squat with your hands on the floor and your knees outside your elbows, leaning until your toes get light. The first step to the crow.', ['Hands shoulder width, fingers spread', 'Knees against the outside of your upper arms', 'Lean forward until your weight is on your hands', 'Keep your head up and eyes forward'], { kit: 'A soft mat' });
  n('f8', 'flow', 'Crow pose', 'hold', 10, ['f7'], 2, 1, ['crow'], 'Balance on your hands with your knees on the backs of your arms and your feet off the floor.', ['Shift your weight forward gently', 'Knees squeeze your upper arms', 'Look slightly ahead, not straight down', 'Practice over a cushion so a fall is soft'], { kit: 'A soft mat' });
  n('f9', 'flow', 'Kick-through', 'reps', 8, ['f6'], 0, 3, ['bearHold', 'crabUp'], 'From a bear position, kick one leg under your body, turn and land in a crab, then come back. A neat way of moving between the floor positions.', ['Start in bear, lift one hand and one foot', 'Sweep the foot through under your body', 'Open into crab, then reverse it', 'Smooth, not rushed'], { each: true });

  /* ===== ADDED: Carry and grip ===== */
  n('g1', 'grip', 'Dead hang', 'hold', 30, [], 1, 0, ['pullHang'], 'Hanging from a bar with relaxed shoulders. A grip builder as well as a stretch.', ['Overhand grip, thumbs around the bar', 'Hang with straight arms', 'Breathe and keep your body still', 'Rest and repeat'], { gym: true, kit: 'Pull-up bar' });
  n('g2', 'grip', 'Farmer carry', 'hold', 40, ['g1'], 0, 1, ['carry'], 'Walk holding a heavy dumbbell or kettlebell in each hand. Grip, traps and core.', ['Stand tall, shoulders back and down', 'Walk with short, controlled steps', 'Squeeze the handles hard', 'Time the walk, rest when your grip fades'], { gym: true, kit: 'Two dumbbells or kettlebells' });
  n('g3', 'grip', 'Towel hang', 'hold', 20, ['g1'], 2, 1, ['pullHang'], 'Hang from a towel draped over the bar, holding the two ends. Much harder on the grip.', ['Drape a towel over the bar and hold both ends', 'Hang with straight arms', 'Keep your shoulders active', 'Stop before your hands slip'], { gym: true, kit: 'Pull-up bar and a towel' });
  n('g4', 'grip', 'Plate pinch', 'hold', 20, ['g2'], 0, 2, [], 'Pinch two weight plates together by the smooth sides and hold them at your side. Great for fingers and thumbs.', ['Smooth sides facing out, thumbs on one side, fingers on the other', 'Stand tall and squeeze', 'Hold for time, then switch hands', 'Start with two light plates'], { each: true, gym: true, kit: 'Weight plates' });
  n('g5', 'grip', 'One-arm hang', 'hold', 10, ['g3'], 2, 2, ['pullHang'], 'Hanging from a bar with one hand. Start by hanging with the other hand on a towel or a foot on a box.', ['Keep the free hand light on the bar to share the load at first', 'Shoulder stays active, do not shrug', 'Build up slowly, this is hard on elbows and fingers', 'Time each hand'], { each: true, gym: true, kit: 'Pull-up bar' });
  n('g6', 'grip', 'Bottoms-up kettlebell hold', 'hold', 20, ['g4'], 0, 3, ['dbPressUp'], 'Hold a kettlebell upside down at shoulder height, handle in your fist. Trains grip and shoulder stability together.', ['Choose a light bell', 'Elbow tucked, wrist straight, bell steady above your hand', 'Squeeze the handle hard', 'Time each side'], { each: true, gym: true, kit: 'Light kettlebell' });


  /* ===== ADDED: more skills and basics ===== */
  n('p16', 'ptt', 'Advanced tuck planche', 'hold', 8, ['p9'], 2, 3, [], 'Like the tuck planche, but your back is flat and your hips drop level with your shoulders. A big step up in straight-arm strength.', ['Start from a solid tuck planche', 'Slowly flatten your back and open your hips a little', 'Keep your arms locked and shoulders leaning forward', 'Short holds, stop before your form goes'], { kit: 'Parallettes' });
  n('p17', 'ptt', 'Straddle planche', 'hold', 5, ['p16'], 2, 4, [], 'Body flat and level with the floor, legs wide, arms straight. The big one.', ['Lean well over your hands', 'Legs wide and straight, toes pointed', 'Squeeze everything and push the floor away', 'Even a one second hold is a massive win'], { kit: 'Parallettes' });
  n('u12', 'pull', 'Tuck front lever', 'hold', 8, ['u4'], 1, 4, [], 'Hanging with your body flipped flat on its back, knees tucked, arms straight. A very cool pulling skill.', ['Start from a hang and pull your knees to your chest', 'Lean back until your back is flat and your hips are level', 'Arms stay straight, shoulders pulled down', 'Build up second by second'], { gym: true, kit: 'Pull-up bar' });
  n('u13', 'pull', 'Advanced tuck front lever', 'hold', 6, ['u12'], 1, 5, [], 'The tuck front lever with your hips and knees opened a little further away from your chest.', ['Get solid on the tuck first', 'Open your hips slightly while keeping your back flat', 'Stay tight through your lats and core'], { gym: true, kit: 'Pull-up bar' });
  n('u14', 'pull', 'Typewriter pull-up', 'reps', 4, ['u11'], 2, 6, [], 'Pull up, then slide across the top from one hand to the other. Strong, controlled and a step towards one-arm work.', ['Wide grip, pull up high', 'Slide your chin across towards one hand and back', 'One side to the other counts as one rep'], { gym: true, kit: 'Pull-up bar' });
  n('u15', 'pull', 'L-sit pull-up', 'reps', 5, ['u5', 'c7'], 1, 6, [], 'A pull-up while holding your legs straight out in front of you. Core and back at the same time.', ['Legs straight out in front, toes pointed', 'Pull up slowly and keep the legs level', 'Lower under control'], { gym: true, kit: 'Pull-up bar' });
  n('u16', 'pull', 'Weighted pull-up', 'reps', 6, ['u4'], 1, 7, [], 'A pull-up with extra weight held between your feet or on a belt. The simple way to keep building strength once bodyweight reps get easy.', ['Hold a light dumbbell between your feet', 'Full hang to chin over bar, no swinging', 'Add weight slowly'], { gym: true, kit: 'Pull-up bar and a dumbbell' });
  n('c19', 'core', 'Dragon flag', 'reps', 3, ['c15'], 1, 5, [], 'Lying on a bench and holding on behind your head, raise your whole body up straight and lower it slowly. Famously hard.', ['Hold the bench behind your head', 'Body stays one straight line from shoulders to toes', 'Lower with control, no sagging at the hips'], { gym: true, kit: 'Bench' });
  n('c20', 'core', 'Hanging L-sit', 'hold', 10, ['c9'], 1, 6, [], 'Hanging from a bar with your legs held straight out in front of you.', ['Shoulders down, arms straight', 'Legs together, straight and level', 'Breathe and keep your ribs down'], { gym: true, kit: 'Pull-up bar' });
  n('k13', 'kit', 'Dumbbell bench press', 'reps', 8, ['k10'], 2, 4, [], 'Lying on the bench, press two dumbbells up from your chest. The classic chest and triceps builder.', ['Feet flat, shoulder blades pinched back on the bench', 'Elbows about 45 degrees from your body', 'Lower until the dumbbells are by your chest, press up smoothly', 'Choose a weight where the last reps are hard'], { gym: true, kit: 'Bench and dumbbells' });
  n('k14', 'kit', 'Incline dumbbell press', 'reps', 8, ['k13'], 2, 5, [], 'The same press with the bench set at a slight angle, so your upper chest and shoulders work more.', ['Bench at about 30 degrees', 'Press up and slightly in', 'Control the way down'], { gym: true, kit: 'Adjustable bench and dumbbells' });
  n('k15', 'kit', 'Dumbbell curl', 'reps', 10, [], 0, 4, [], 'Curl two dumbbells up to your shoulders. Good, simple arm work that helps your pull-ups too.', ['Elbows pinned to your sides', 'Curl up, squeeze, lower slowly', 'No swinging your body'], { gym: true, kit: 'Dumbbells' });
  n('k16', 'kit', 'Dumbbell lateral raise', 'reps', 12, ['k3'], 1, 4, [], 'Raise light dumbbells out to the sides up to shoulder height. Builds the side of the shoulders.', ['Light weights, slight bend in the elbows', 'Lift to shoulder height, lead with your elbows', 'Lower slowly, no shrugging'], { gym: true, kit: 'Light dumbbells' });
  n('k17', 'kit', 'Overhead triceps extension', 'reps', 10, ['k3'], 0, 5, [], 'Hold one dumbbell overhead with both hands, bend your elbows to lower it behind your head, then straighten. Triceps for your dips and push-ups.', ['Elbows point forward and stay close to your head', 'Lower slowly behind your head', 'Straighten fully at the top'], { gym: true, kit: 'Dumbbell' });


  /* ===== ADDED: Stretch tree ===== */
  n('x1', 'flex', 'Lying hamstring stretch', 'hold', 30, [], 1, 0, [], 'Lying on your back, loop a towel round one foot and raise that leg towards the ceiling. The gentlest way into tight hamstrings.', ['Other leg stays flat on the floor', 'Keep the raised knee as straight as you comfortably can', 'Pull gently on the towel, no bouncing', 'Test: can you get your leg to vertical with a straight knee?'], { each: true, hint: 'Hold a strong but relaxed stretch' });
  n('x2', 'flex', 'Seated forward fold', 'hold', 30, ['x1'], 1, 1, [], 'Sitting with your legs straight out, fold forward from the hips and reach for your toes.', ['Sit tall first, then hinge from the hips', 'Soft knees are fine to start with', 'Reach towards your shins, ankles or toes, wherever you get to', 'Test: can you reach your toes with a flat back?'], { hint: 'Breathe out and let it sink a bit deeper each breath' });
  n('x3', 'flex', 'Standing toe touch', 'hold', 20, ['x2'], 1, 2, [], 'Standing, fold forward and hang with straight legs, working towards fingertips on your toes.', ['Feet hip width, fold from the hips', 'Let your head and arms hang heavy', 'Straighten your knees a little more each week', 'Test: fingertips to toes with straight legs'], { hint: 'Hang, do not pull' });
  n('x4', 'flex', 'Palms to the floor fold', 'hold', 20, ['x3'], 1, 3, [], 'The same fold, but your whole palms rest flat on the floor with your legs straight. This is the flexibility that makes pike holds and pike push-ups feel good.', ['Legs stay straight, bum high over your heels', 'Walk your hands back towards your feet if you need to', 'Ease the weight slightly onto your hands', 'Test: palms flat on the floor, legs straight'], { hint: 'Breathe and let your back muscles relax' });
  n('x5', 'flex', 'Pike stretch, chest to thighs', 'hold', 30, ['x4'], 1, 4, [], 'Sitting with your legs straight, fold right down so your chest rests on your thighs and your hands reach past your feet. The real pike position.', ['Sit on a folded towel if your back rounds', 'Hinge from the hips and reach long, not round', 'Pull your toes back towards you', 'Test: chest on thighs, hands past your feet'], { hint: 'Slow and relaxed, over weeks, not days' });
  n('x6', 'flex', 'Wrist stretch, palms down', 'hold', 30, [], 0, 0, [], 'On hands and knees with your fingers pointing back towards your knees, gently sit your hips back. Gets your wrists ready for planche leans and holds.', ['Palms flat, fingers pointing at your knees', 'Sit back slowly until you feel a stretch, not pain', 'Fingers stay spread and pressed down', 'Test: sit your hips onto your heels with palms flat'], { hint: 'Strong stretch in the forearm, nothing sharp' });
  n('x7', 'flex', 'Wrist stretch, palms up', 'hold', 30, ['x6'], 0, 1, [], 'The opposite stretch. On hands and knees with the backs of your hands on the floor and fingers pointing back at your knees.', ['Go very gently, this one is stronger than it looks', 'Rock back a little at a time', 'Come out of it if you get tingling'], { hint: 'Very gentle, a small stretch is enough' });
  n('x8', 'flex', 'Shoulder extension stretch', 'hold', 30, ['x7'], 0, 2, [], 'With your back to a bench or sofa, hands on the edge behind you, fingers pointing back, slowly lower your bum towards the floor. Opens the front of the shoulders, which planche and dips need.', ['Hands shoulder width on the edge, fingers pointing forward or back', 'Slide your bum forward and bend your knees to lower', 'Stop at a strong stretch in the front of your shoulders', 'Test: bum off the seat with your elbows still straight'], { kit: 'Bench or sofa' });
  n('x9', 'flex', 'Doorway chest stretch', 'hold', 30, ['x8'], 0, 3, [], 'Forearm on a door frame, elbow at shoulder height, gently turn your body away. Opens your chest and the front of your shoulders.', ['Elbow at shoulder height, forearm flat on the frame', 'Step through slightly and turn away', 'Try a slightly higher and lower arm position', 'Do both sides'], { each: true });
  n('x10', 'flex', 'Lat stretch on a wall', 'hold', 30, ['x9'], 0, 4, [], 'Hands on a wall or high bar, step back and sink your chest down. Opens the shoulders and lats for handstand and hanging work.', ['Hands shoulder width on a wall at hip height', 'Walk back until your body is a flat table shape', 'Sink your chest down between your arms', 'Test: arms by your ears with a flat back and ribs not flaring'], { hint: 'Keep your ribs down, do not arch' });
  n('x11', 'flex', 'Hip flexor lunge stretch', 'hold', 30, [], 2, 0, [], 'In a long lunge with your back knee down, tuck your pelvis under and lean forward gently. Opens the front of the hips.', ['Back knee on a cushion', 'Squeeze the bum on the back leg side', 'Tuck your tailbone under, do not arch your back', 'Reach the same side arm up for more'], { each: true });
  n('x12', 'flex', 'Frog stretch', 'hold', 30, ['x11'], 2, 1, [], 'On hands and knees, slide your knees wide with your feet turned out and sink your hips back. Great for the inner thighs and for planche and frog stand hips.', ['Knees on a soft mat', 'Rock your hips back towards your heels', 'Go slowly, this one is strong', 'Test: forearms flat on the floor with hips back'], { hint: 'Ease in, it gets better week by week' });
  n('x13', 'flex', 'Calf stretch on a wall', 'hold', 30, [], 2, 2, [], 'Hands on a wall, one foot back with the heel down and the leg straight. Helps your squats, pikes and handstands.', ['Back heel stays on the floor', 'Back leg straight, hips square', 'Lean in until you feel it in the calf'], { each: true });
  n('x14', 'flex', 'Thread the needle', 'hold', 30, [], 2, 3, [], 'On hands and knees, slide one arm under your body along the floor and rest your shoulder and cheek down. Opens your upper back and shoulders.', ['Hips stay over your knees', 'Reach long and let your shoulder sink', 'Breathe into your upper back', 'Swap sides'], { each: true });

  /* ---------- session templates ---------- */
  TR.tmpl = [
    { id: 'A', name: 'Push and core', trees: ['push', 'dip', 'hs', 'core'], must: ['push', 'dip'], min: 35, home: true, line: 'Push-ups, dips, a handstand skill and core.' },
    { id: 'B', name: 'Legs and handstand', trees: ['legs', 'hinge', 'hs', 'core'], must: ['legs', 'hinge'], min: 35, home: true, line: 'Squats, hinge work, handstand skill and core.' },
    { id: 'C', name: 'Full body', trees: ['push', 'row', 'legs', 'core'], must: ['push', 'row', 'legs'], min: 40, home: true, line: 'A bit of everything.' },
    { id: 'M', name: 'Mobility and skills', trees: ['mob', 'hs', 'core'], min: 30, home: true, line: 'Mobility work, a handstand skill and core.' },
    { id: 'G', name: 'Gym pull', trees: ['pull', 'kit', 'push', 'core'], must: ['pull'], min: 40, gym: true, line: 'Pull-ups and the bar, a weights move, plus push and core.' },
    { id: 'K', name: 'Gym weights', trees: ['kit', 'legs', 'hinge', 'core'], must: ['legs'], min: 40, gym: true, line: 'Dumbbells and kettlebells, plus legs and core.' },
    { id: 'S', name: 'Skills only', trees: ['hs', 'core', 'push'], min: 20, home: true, light: true, line: 'A shorter session on handstand, L-sit and planche. Quality over effort.' },
    { id: 'X', name: 'Stretch session', trees: ['flex', 'mob'], min: 20, home: true, light: true, soft: true, line: 'Hamstrings, wrists, shoulders and hips. Slow and calm, good on any day.' },
    { id: 'R', name: 'Easy day', trees: ['mob', 'flow', 'core'], min: 20, home: true, light: true, soft: true, line: 'Slow mobility, a gentle crawl and easy core. Good when you are sore.' },
    { id: 'F', name: 'Floor flow and power', trees: ['flow', 'power', 'core'], min: 25, home: true, line: 'Crawling, jumping and core. Fun and a bit of a sweat.' },
    { id: 'P', name: 'Power legs', trees: ['power', 'legs', 'hinge', 'core'], must: ['legs'], min: 35, home: true, line: 'Jumps, single-leg work, hinge and core.' },
    { id: 'Q', name: 'Pull and core', trees: ['row', 'hinge', 'core', 'flow'], must: ['row'], min: 35, home: true, line: 'Rows, hinge work, core and a gentle crawl. The pulling day at home.' },
    { id: 'U', name: 'Upper strength', trees: ['push', 'row', 'dip', 'hs'], must: ['push', 'row'], min: 40, home: true, line: 'Push, row, dips and a handstand skill. Home friendly.' },
    { id: 'B', name: 'Conditioning', trees: ['power', 'flow', 'push', 'legs'], min: 25, home: true, line: 'Burpees, crawls, jumps and push-ups. Short and sweaty.' },
    { id: 'H', name: 'Gym grip and carry', trees: ['grip', 'pull', 'kit', 'core'], must: ['pull'], min: 40, gym: true, line: 'Hangs, carries, bar work and a weights move.' }
  ];

  TR.warm = ['Wrist circles and rocks, 30 seconds each way', 'Arm circles and shoulder shrugs, 10 each', 'Cat-cow, 8 slow reps', 'A few easy bodyweight squats and a plank, 20 seconds'];

  /* warm-up moves, each with a count or a time and a how-to */
  TR.wu = {};
  function w(id, name, kind, tgt, show, poses, what, cues, each) {
    TR.wu[id] = { id: id, name: name, kind: kind, tgt: tgt, show: show, poses: poses, what: what, cues: cues, each: !!each, tree: 'mob', kit: '', gym: false, hint: '' };
  }
  w('w1', 'Arm circles', 'reps', 10, '10 each way', ['carry', 'dbPressUp'], 'Big, slow circles with straight arms to loosen your shoulders.', ['Stand tall with your arms straight out to the sides', 'Make big slow circles, 10 forwards then 10 backwards', 'Ribs down, neck relaxed']);
  w('w2', 'Cat-cow', 'reps', 8, '8 slow reps', ['catDown', 'cowUp'], 'On hands and knees, round your back then arch it. Wakes up your spine.', ['Hands under shoulders, knees under hips', 'Breathe out and round your back, chin to chest', 'Breathe in and arch your back, head up', 'Move slowly through the whole spine']);
  w('w3', 'Wrist circles and rocks', 'hold', 45, '45 seconds', ['thorDown'], 'Warms up your wrists before you put your weight on them.', ['On hands and knees, circle each wrist both ways', 'Then rock gently forward and back with your fingers pointing forward', 'Try fingers pointing sideways too if it feels fine', 'It should feel like a stretch, never pain']);
  w('w4', 'Scapular push-ups', 'reps', 10, '10 slow reps', ['plankHigh'], 'In a high plank with straight arms, let your chest sink between your shoulder blades, then push the floor away.', ['Arms stay straight the whole time', 'Shoulder blades squeeze together, then spread apart', 'Small and slow']);
  w('w5', 'Hip circles', 'reps', 8, '8 each way, each leg', [], 'Standing on one leg, draw big circles with your other knee. Loosens up your hips.', ['Hold a wall if you need to', 'Lift your knee and draw the biggest circle you can', '8 one way and 8 the other, then swap legs']);
  w('w6', 'Ankle rocks', 'reps', 10, '10 each side', [], 'Rocking your knee over your toes to loosen your ankles for squats.', ['Half kneeling with your front foot flat on the floor', 'Rock your knee forward over your toes, heel stays down', 'Back and forth 10 times, then swap sides']);
  w('w7', 'Arm swings', 'reps', 10, '10 cross and open', [], 'Swing your arms across your chest and open them wide to warm up your chest and upper back.', ['Stand tall, arms out to the sides', 'Swing them across and hug yourself, then fling them open', 'Keep it loose and relaxed']);
  w('w8', 'Shoulder shrugs', 'reps', 10, '10 slow shrugs', [], 'Lift your shoulders to your ears and let them drop. A quick way to wake up the muscles round your neck and shoulders.', ['Shrug up slowly and hold for a second', 'Let them drop and relax fully', 'Roll them back a few times at the end']);
  w('w9', 'Plank', 'hold', 20, '20 seconds', ['plankF'], 'On your forearms with a straight body. Gets your core and shoulders switched on.', ['Elbows under shoulders', 'Squeeze your bum and tummy', 'No sagging or piking']);
  w('w10', 'Dead bug', 'reps', 6, '6 each side', ['deadBug'], 'Lying on your back, lower your opposite arm and leg slowly. A gentle core wake-up.', ['Lower back pressed into the floor', 'Move opposite arm and leg together', 'Slow beats fast'], true);

  /* warm-ups are built from two basics, then the first move of each area a session works, then the second */
  TR.warmup = {
    base: ['w1', 'w2'],
    areas: { upper: ['w3', 'w4'], lower: ['w5', 'w6'], pull: ['w7', 'w8'], core: ['w9', 'w10'] }
  };

  /* these count towards your daily push-up total when you log them in a workout (wall push-ups and pike push-ups do not) */
  TR.pushupIds = ['p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p10', 'p11', 'p12', 'p13', 'p14'];

  /* the bread and butter moves a session of each type always includes. main = same-level variants to rotate, fb = easier fallbacks */
  TR.staples = {
    push: { main: ['p3', 'p10', 'p11', 'p5'], fb: ['p2', 'p1'] },
    dip: { main: ['d4'], fb: ['d3', 'd1'] },
    pull: { main: ['u4', 'u10', 'u11'], fb: ['u3', 'u2', 'u1'] },
    row: { main: ['r3', 'r5'], fb: ['r2', 'r1'] },
    legs: { main: ['l1', 'l2'], fb: ['l1'] },
    hinge: { main: ['h1', 'h2'], fb: ['h1'] },
    core: { main: ['c2', 'c12'], fb: ['c1'] }
  };

  TR.weekTarget = 4;
  TR.kits = {
    home: ['Short wooden parallettes', 'A big open space', 'A wall'],
    gym: ['Pull-up bars', 'Dip bars', 'A bench', 'Dumbbells', 'Kettlebells']
  };

  /* defaults for a fresh account: steps marked as done already */
  TR.start = ['p1', 'u1', 'u2', 'u3', 'c1'];
  TR.goalsDefault = ['s7', 'p9', 'c7', 'l6', 'u8'];

  /* ---------- stick-figure poses (side view, facing right, ground at y=72) ---------- */
  function P(h, nk, p, e, w, k, f, x) { var o = { h: h, n: nk, p: p, e: e, w: w, k: k, f: f }; if (x) for (var q in x) o[q] = x[q]; return o; }
  var G = ['g'];
  var PO = TR.poses = {};
  function add(name, pose, props) { pose.props = props || G; PO[name] = pose; }
  var PTT = function (x) { return ['ptt', x]; };

  /* push family */
  add('wallUp', P([86, 27], [78, 30], [63, 46], [91, 31], [104, 32], [50, 59], [38, 72]), ['g', ['wall', 104]]);
  add('wallDown', P([99, 35], [92, 38], [76, 50], [96, 44], [104, 34], [60, 61], [44, 72]), ['g', ['wall', 104]]);
  add('inclUp', P([90, 32], [82, 36], [52, 52], [88, 43], [94, 50], [34, 62], [16, 72]), ['g', ['bench', 84, 50, 112]]);
  add('inclDown', P([94, 42], [86, 44], [54, 56], [80, 50], [94, 50], [36, 64], [16, 72]), ['g', ['bench', 84, 50, 112]]);
  add('plankHigh', P([96, 38], [88, 42], [54, 54], [90, 57], [92, 72], [37, 63], [20, 72]));
  add('pushDown', P([98, 62], [90, 64], [56, 68], [80, 69], [94, 72], [38, 70], [20, 72]));
  add('pttDown', P([92, 64], [86, 66], [54, 69], [78, 65], [96, 62], [36, 70], [20, 72]), ['g', PTT(96)]);
  add('pseudoPl', P([106, 38], [98, 42], [62, 54], [94, 57], [88, 72], [42, 63], [24, 72]));
  add('plLean', P([110, 44], [102, 48], [64, 54], [96, 60], [88, 72], [44, 63], [26, 70]));
  add('tuckPl', P([102, 40], [94, 44], [72, 46], [91, 53], [88, 62], [88, 50], [74, 58]), ['g', PTT(88)]);

  /* dips + support */
  add('benchDipUp', P([46, 24], [44, 30], [54, 48], [42, 40], [40, 50], [74, 52], [76, 72]), ['g', ['bench', 8, 50, 46]]);
  add('benchDipDown', P([46, 34], [44, 40], [54, 58], [34, 44], [40, 50], [74, 58], [76, 72]), ['g', ['bench', 8, 50, 46]]);
  add('supportHold', P([60, 26], [60, 34], [58, 56], [60, 44], [60, 54], [58, 64], [56, 72]), ['g', PTT(60)]);
  add('dipDown', P([62, 38], [60, 46], [58, 66], [50, 50], [60, 54], [52, 68], [40, 66]), ['g', PTT(60)]);
  add('lTuck', P([60, 36], [60, 44], [58, 66], [60, 54], [60, 64], [72, 60], [66, 70]), ['g', PTT(60)]);
  add('lOne', P([60, 36], [60, 44], [58, 66], [60, 54], [60, 64], [76, 64], [94, 64], { k2: [72, 60], f2: [66, 70] }), ['g', PTT(60)]);
  add('lSit', P([60, 36], [60, 44], [58, 66], [60, 54], [60, 64], [76, 64], [94, 64]), ['g', PTT(60)]);
  add('vSit', P([56, 38], [58, 46], [58, 68], [60, 56], [60, 66], [76, 54], [90, 40]), ['g', PTT(60)]);

  add('footSup', P([50, 34], [52, 42], [56, 64], [53, 52], [56, 64], [76, 68], [96, 71]), ['g', PTT(56)]);
  add('oneFoot', P([50, 34], [52, 42], [56, 64], [53, 52], [56, 64], [76, 68], [96, 71], { k2: [76, 60], f2: [96, 54] }), ['g', PTT(56)]);
  add('frog', P([98, 50], [90, 50], [66, 44], [92, 59], [86, 64], [88, 55], [70, 60]), ['g', PTT(86)]);
  add('elbowLever', P([102, 48], [93, 50], [68, 52], [80, 56], [84, 64], [48, 52], [28, 52]), ['g', PTT(84)]);

  /* pull + hang */
  var BAR = ['bar', 8, 34, 86];
  add('pullHang', P([54, 26], [58, 30], [58, 52], [60, 18], [60, 8], [56, 62], [58, 71]), ['g', BAR]);
  add('scap', P([54, 22], [58, 25], [58, 48], [60, 16], [60, 8], [56, 58], [58, 68]), ['g', BAR]);
  add('pullTop', P([58, 8], [58, 17], [58, 40], [50, 22], [60, 8], [56, 52], [54, 62]), ['g', BAR]);
  add('chestBar', P([62, 6], [56, 16], [46, 40], [48, 22], [60, 8], [40, 52], [38, 62]), ['g', BAR]);
  add('explosive', P([64, 2], [58, 10], [54, 32], [50, 18], [60, 6], [50, 44], [48, 54]), ['g', BAR]);
  add('muscleUp', P([60, 18], [60, 26], [56, 44], [60, 38], [60, 36], [54, 56], [52, 66]), ['g', ['bar', 36, 36, 86]]);
  add('hangKnee', P([54, 26], [58, 30], [58, 52], [60, 18], [60, 8], [72, 48], [64, 56]), ['g', BAR]);
  add('hangLeg', P([54, 26], [58, 30], [58, 52], [60, 18], [60, 8], [76, 50], [94, 48]), ['g', BAR]);
  add('toesBar', P([54, 24], [58, 28], [56, 46], [60, 18], [60, 8], [62, 28], [64, 12]), ['g', BAR]);

  /* row */
  add('superman', P([84, 58], [76, 62], [46, 66], [88, 58], [98, 54], [30, 62], [14, 56]), ['g']);
  add('rowUnder', P([68, 58], [60, 54], [36, 64], [64, 50], [66, 44], [26, 68], [14, 72]), ['g', ['bar', 44, 30, 92], ['post', 34, 44], ['post', 88, 44]]);
  add('rowTop', P([70, 48], [64, 48], [38, 60], [72, 52], [66, 44], [26, 66], [14, 72]), ['g', ['bar', 44, 30, 92], ['post', 34, 44], ['post', 88, 44]]);
  add('tableRow', P([70, 48], [64, 48], [44, 58], [72, 52], [66, 44], [32, 58], [34, 72]), ['g', ['bar', 44, 30, 92], ['post', 34, 44], ['post', 88, 44]]);

  /* legs */
  add('squatUp', P([60, 12], [60, 22], [60, 44], [68, 32], [76, 34], [60, 58], [62, 72]));
  add('squatDown', P([54, 26], [48, 32], [30, 56], [62, 34], [76, 34], [56, 52], [48, 72]));
  add('splitUp', P([58, 14], [58, 24], [58, 44], [64, 34], [68, 44], [66, 58], [70, 72], { k2: [48, 60], f2: [38, 72] }));
  add('splitDown', P([58, 26], [58, 36], [58, 56], [64, 46], [68, 56], [76, 56], [76, 72], { k2: [48, 66], f2: [36, 72] }));
  add('bulgUp', P([58, 14], [58, 24], [56, 44], [64, 34], [68, 44], [66, 58], [68, 72], { k2: [42, 58], f2: [22, 56] }), ['g', ['bench', 6, 56, 28]]);
  add('bulgDown', P([56, 28], [56, 38], [56, 58], [62, 46], [68, 54], [74, 58], [74, 72], { k2: [42, 68], f2: [22, 56] }), ['g', ['bench', 6, 56, 28]]);
  add('skater', P([54, 30], [52, 38], [54, 56], [62, 46], [70, 50], [72, 58], [66, 72], { k2: [40, 66], f2: [26, 60] }));
  add('pistolUp', P([58, 14], [58, 24], [58, 44], [66, 34], [74, 36], [58, 58], [58, 72], { k2: [70, 44], f2: [88, 44] }));
  add('pistolDown', P([52, 30], [46, 36], [30, 58], [66, 40], [80, 40], [58, 54], [46, 72], { k2: [62, 57], f2: [94, 56] }));

  /* hinge */
  add('bridgeDown', P([18, 68], [26, 68], [50, 68], [36, 69], [46, 70], [70, 54], [76, 72]));
  add('bridgeUp', P([18, 68], [28, 68], [52, 50], [38, 69], [48, 70], [74, 52], [78, 72]));
  add('slBridge', P([18, 68], [28, 68], [52, 50], [38, 69], [48, 70], [76, 40], [98, 32], { k2: [74, 52], f2: [78, 72] }));
  add('rdlUp', P([60, 12], [60, 22], [60, 44], [62, 34], [64, 44], [60, 58], [60, 72]));
  add('rdlDown', P([98, 42], [90, 42], [58, 44], [92, 52], [92, 62], [58, 58], [58, 72], { k2: [40, 44], f2: [22, 44] }));
  add('nordicUp', P([41, 22], [40, 30], [40, 52], [46, 40], [52, 40], [40, 70], [24, 72]));
  add('nordicDown', P([74, 40], [66, 44], [52, 56], [76, 50], [80, 62], [40, 70], [24, 72]));

  /* core */
  add('deadBug', P([12, 68], [24, 68], [50, 68], [24, 56], [24, 44], [50, 50], [66, 50]));
  add('plankF', P([94, 46], [86, 50], [54, 58], [86, 70], [100, 71], [38, 65], [22, 72]));
  add('hollow', P([14, 58], [32, 64], [56, 70], [24, 60], [12, 54], [76, 64], [96, 56]));

  /* handstand */
  add('pikeHold', P([86, 52], [80, 46], [50, 26], [84, 60], [88, 72], [37, 49], [24, 72]));
  add('pikeElev', P([86, 54], [80, 48], [54, 26], [84, 60], [88, 72], [44, 50], [24, 58]), ['g', ['box', 4, 58, 34]]);
  add('pikePush', P([88, 66], [78, 60], [52, 32], [72, 66], [88, 72], [38, 52], [22, 72]));
  add('wallPlank', P([26, 50], [32, 52], [70, 52], [33, 62], [34, 72], [90, 50], [112, 48]), ['g', ['wall', 112]]);
  add('c2w', P([46, 52], [52, 46], [56, 28], [52, 58], [52, 72], [62, 16], [68, 6]), ['g', ['wall', 70]]);
  add('b2w', P([57, 52], [60, 46], [56, 26], [60, 58], [60, 72], [48, 15], [40, 6]), ['g', ['wall', 36]]);
  add('kickUp', P([60, 50], [64, 46], [54, 30], [66, 59], [66, 72], [46, 20], [40, 10], { k2: [40, 40], f2: [28, 46] }));
  add('freeHS', P([57, 52], [60, 46], [60, 28], [60, 58], [60, 72], [60, 16], [60, 4]));
  add('hspuDown', P([58, 62], [60, 56], [56, 38], [52, 64], [60, 72], [50, 26], [44, 12]), ['g', ['wall', 40]]);
  /* mobility */
  add('wallAngelDown', P([24, 12], [24, 22], [24, 46], [26, 34], [27, 46], [26, 60], [25, 72]), ['g', ['wall', 8]]);
  add('wallAngelUp', P([24, 12], [24, 22], [24, 46], [30, 14], [27, 3], [26, 60], [25, 72]), ['g', ['wall', 8]]);
  add('foldHang', P([92, 64], [84, 56], [56, 40], [80, 66], [66, 72], [56, 56], [56, 72]));
  add('thorDown', P([84, 44], [74, 44], [40, 48], [75, 58], [76, 72], [40, 68], [22, 72]));
  add('thorUp', P([84, 38], [72, 42], [40, 48], [80, 30], [86, 16], [40, 68], [22, 72]));
  add('hipA', P([52, 34], [52, 44], [52, 66], [62, 54], [70, 62], [76, 62], [60, 70], { k2: [38, 62], f2: [30, 70] }));
  add('hipB', P([52, 34], [52, 44], [52, 66], [42, 54], [34, 62], [38, 62], [30, 70], { k2: [76, 62], f2: [60, 70] }));
  add('cossack', P([52, 26], [52, 36], [52, 58], [66, 42], [78, 38], [68, 66], [72, 72], { k2: [33, 65], f2: [14, 72] }));
  add('bridgeDeep', P([24, 64], [34, 56], [64, 36], [32, 66], [30, 72], [82, 52], [88, 72]));

  /* weights */
  add('dbRowDown', P([86, 34], [76, 38], [42, 44], [76, 52], [76, 66], [44, 58], [44, 72]));
  add('dbRowUp', P([86, 34], [76, 38], [42, 44], [60, 48], [66, 58], [44, 58], [44, 72]));
  add('dbPressDown', P([58, 14], [58, 24], [58, 46], [66, 34], [62, 22], [58, 60], [58, 72]));
  add('dbPressUp', P([58, 14], [58, 24], [58, 46], [64, 14], [60, 2], [58, 60], [58, 72]));
  add('swingDown', P([88, 36], [78, 40], [46, 46], [70, 54], [62, 60], [50, 60], [52, 72]));
  add('swingUp', P([58, 12], [58, 22], [58, 44], [70, 26], [84, 28], [58, 58], [58, 72]));
  add('carry', P([58, 12], [58, 22], [58, 44], [60, 34], [62, 48], [58, 58], [58, 72]));
  add('tguLie', P([12, 68], [22, 68], [48, 68], [24, 54], [24, 40], [62, 52], [56, 72]));
  /* warm-up extras */
  add('catDown', P([80, 58], [74, 48], [40, 44], [75, 60], [76, 72], [40, 68], [22, 72]));
  add('cowUp', P([90, 32], [74, 46], [40, 54], [75, 60], [76, 72], [40, 68], [22, 72]));

  /* ===== ADDED poses ===== */
  add('declUp', P([100, 50], [92, 54], [60, 50], [94, 62], [98, 72], [44, 52], [28, 54]), ['g', ['bench', 4, 54, 32]]);
  add('birdDog', P([88, 40], [76, 42], [42, 46], [88, 42], [102, 40], [28, 47], [12, 47], { k2: [40, 68], f2: [22, 72] }));
  add('bearHold', P([92, 40], [84, 42], [50, 50], [88, 58], [90, 72], [54, 62], [48, 72]));
  add('bearStep', P([94, 40], [86, 42], [52, 50], [96, 56], [102, 72], [44, 60], [38, 72], { k2: [60, 64], f2: [52, 72] }));
  add('crabUp', P([44, 34], [52, 40], [80, 46], [46, 58], [44, 72], [92, 54], [98, 72]));
  add('crabDown', P([44, 40], [52, 46], [80, 62], [46, 60], [44, 72], [92, 54], [98, 72]));
  add('crow', P([90, 34], [80, 38], [54, 40], [86, 54], [90, 72], [78, 50], [62, 52]));
  add('jumpUp', P([58, 6], [58, 16], [58, 38], [62, 10], [60, 0], [60, 52], [56, 64]));
  add('tuckJump', P([58, 6], [58, 16], [58, 38], [64, 26], [66, 38], [72, 40], [62, 52]));
  add('jumpFly', P([76, 20], [70, 28], [50, 40], [84, 32], [98, 34], [64, 50], [54, 62]));
  add('stepUpA', P([46, 12], [46, 22], [50, 44], [52, 34], [54, 46], [66, 48], [70, 56], { k2: [48, 58], f2: [44, 72] }), ['g', ['box', 60, 56, 100]]);
  add('stepUpB', P([76, 6], [76, 16], [76, 38], [78, 28], [78, 40], [78, 48], [78, 56], { k2: [84, 42], f2: [84, 50] }), ['g', ['box', 60, 56, 100]]);
  add('calfDown', P([58, 14], [58, 24], [58, 46], [60, 36], [60, 48], [58, 60], [58, 72]));
  add('calfUp', P([58, 8], [58, 18], [58, 40], [60, 30], [60, 42], [58, 56], [60, 68]));
})();
