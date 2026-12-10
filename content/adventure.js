/* A choice stores its own explanation so feedback answers the choice actually made. */
(() => {
    const q = (prompt, choices, answer, why, visual = null) => ({ prompt, choices, answer, why, visual });
    const map = (left, right, edges) => ({ type: 'map', left, right, edges });
    BLOCKBOUND.intro = [
        ['Ivo', 'I used to know every crossing in this valley. This morning, a path vanished beneath my boots.'],
        ['The Archivist', 'The gates, the bridges, even the houses are held together by connections. Someone has broken their rules.'],
        ['Ivo', 'Then we learn the rules. One connection at a time.']
    ];
    BLOCKBOUND.adventures = [
        { name: 'The Broken Bridge', topic: 'Relations & ordered pairs', icon: 'branch', place: 'Willow Crossing', speaker: 'Ivo', line: 'The river took the middle span. The keystone still remembers which bank comes first.', questions: [
                q('The bridge accepts (source, destination). Cross from Willow to Slate. Which rune restores the span?', ['(Slate, Willow)', '(Willow, Slate)', '(Willow, Willow)'], 1, ['That pair leads back from Slate to Willow. The direction is reversed.', 'Willow is the source and Slate is the destination. The restored span carries Ivo across.', 'That loop returns to Willow without crossing the river.'])
            ] },
        { name: 'Village of Connections', topic: 'Mapping diagrams', icon: 'home', place: 'Alder Village', speaker: 'Mira · Gatekeeper', line: 'Our gate follows the village register. Read the routes before you pull a lever.', questions: [
                q('Trace Mira’s arrow on the register. Which destination should her lever connect?', ['The mill', 'The forge', 'The inn'], 2, ['The mill is Ivo’s destination, not Mira’s. The gate drops its safety cage.', 'Pax connects to the forge. Follow the arrow starting specifically at Mira.', 'Mira’s arrow ends at the inn. Her route opens the village gate.'], map(['Ivo', 'Mira', 'Pax'], ['Mill', 'Forge', 'Inn'], [[0, 0], [1, 2], [2, 1]]))
            ] },
        { name: 'The Crystal Temple', topic: 'Properties of relations', icon: 'gem', place: 'Amethyst Hollow', speaker: 'The Archivist', line: 'The crystals repeat each signal in reverse. Listen to what their pattern guarantees.', questions: [
                q('On {a,b,c}, the crystal links are R = {(a,b), (b,a)}. Which property holds?', ['Reflexive', 'Transitive', 'Symmetric'], 2, ['No crystal links to itself. Reflexivity would require (a,a), (b,b), and (c,c).', 'The chain a → b → a would require (a,a), which is absent.', 'Every listed pair has its reverse. The crystals resonate together and release the temple door.'])
            ] },
        { name: 'The Function Portal', topic: 'Functions vs. relations', icon: 'compass', place: 'Riftwood Gate', speaker: 'Ivo', line: 'Three rune patterns. Only one can give every traveller a single destination.', questions: [
                q('For A = {1,2} and B = {p,q}, which portal pattern defines a function A → B?', ['1 → p, 2 → p', '1 → p, 1 → q, 2 → p', '1 → q only'], 0, ['Each input has exactly one output. Sharing p is allowed; the portal stabilizes.', 'Input 1 has two different outputs. The rift cannot choose a destination.', 'Input 2 has no output, so the rule is not a total function on A.'])
            ] },
        { name: 'The Function Machine', topic: 'Evaluating functions', icon: 'settings', place: 'Copperworks', speaker: 'Mira · Engineer', line: 'This press makes the vault key. Set its output dial before the gears engage.', questions: [
                q('The press runs f(x) = 2x + 3. A block marked 4 enters. Set the output dial.', ['14', '11', '10'], 1, ['Multiplication happens before addition: 2 · 4 + 3 = 8 + 3, not 2(4 + 3).', 'Substitute 4: f(4) = 2(4) + 3 = 11. The press forges the vault key.', 'Doubling 4 gives 8. The rule then adds 3, not 2.'])
            ] },
        { name: 'The Ancient Vault', topic: 'Types of functions', icon: 'lock', place: 'The Three Seals', speaker: 'Vault Keeper', line: 'One seal forbids collisions. One admits no gaps. The last demands a perfect pairing.', questions: [
                q('First seal: 1 → p and 2 → q, with codomain {p,q,r}. Which description is exact?', ['Onto only', 'Bijective', 'Injective, not onto'], 2, ['The codomain element r is missing from the range, so this is not onto.', 'A bijection must reach r as well.', 'Distinct inputs have distinct outputs, but r is unused. The first seal turns.']),
                q('Second seal: 1 → p, 2 → p, 3 → q; codomain {p,q}. Classify the mapping.', ['Onto, not injective', 'Injective, not onto', 'Not a function'], 0, ['Both codomain elements are reached, but 1 and 2 collide at p. The second seal opens.', 'The shared value p prevents injectivity, and no codomain element is missed.', 'Different inputs may share an output. Every input still has exactly one.']),
                q('Last seal: send {1,2,3} to {p,q,r}. Which map is bijective?', ['1 → p, 2 → p, 3 → r', '1 → q, 2 → r, 3 → p', '1 → r, 2 → q, 3 → q'], 1, ['Two inputs share p and q is missed. The seal detects both defects.', 'Every destination is used once. The final seal releases the vault.', 'Two inputs share q and p has no preimage.'])
            ] },
        { name: 'The Mathematical Guardian', topic: 'The final encounter', icon: 'sword', place: 'The Last Threshold', speaker: 'The Guardian', line: 'You have followed the connections this far. Show me that you understand what keeps them whole.', questions: [
                q('First ward: if |A| = 2 and |B| = 3, how many ordered pairs lie in A × B?', ['5', '8', '6'], 2, ['Sizes add for certain unions, but a Cartesian product pairs every choice with every other.', 'Count 2 choices of first coordinate times 3 choices of second coordinate.', 'There are 2 · 3 = 6 pairs. Ivo breaks the first ward.']),
                q('A ward receives 1 → a and 2 → a with codomain {a,b}. What is the range?', ['{a}', '{a,b}', '{1,2}'], 0, ['Only a is actually reached. The range reveals a gap in the ward.', 'That is the codomain; b has no incoming arrow.', 'Those are the inputs, not the reached outputs.']),
                q('Which three properties make the guardian’s sigil an equivalence relation?', ['Reflexive, antisymmetric, transitive', 'Reflexive, symmetric, transitive', 'Irreflexive, symmetric, transitive'], 1, ['That combination defines a partial order, not necessarily an equivalence relation.', 'Reflexive, symmetric, and transitive together define an equivalence relation.', 'Equivalence requires every element to relate to itself.']),
                q('Chain f(x) = x + 2 and g(x) = 3x. What is (g ∘ f)(4)?', ['14', '10', '18'], 2, ['14 is f(g(4)). The displayed composition applies f first.', 'Start with f(4) = 6. Now apply g, which triples 6.', 'First f(4) = 6; then g(6) = 18. The chained wards fall.']),
                q('The final portal must reverse every route over its entire codomain. What must its function be?', ['Injective only', 'Bijective', 'Surjective only'], 1, ['Injectivity prevents collisions but can leave outputs without a preimage.', 'A bijection reaches every destination exactly once. Reversing the arrows restores the world.', 'Surjectivity covers all outputs, but shared outputs make a reverse route ambiguous.'])
            ] }
    ];
})();
