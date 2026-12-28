type Vocabulary = {
    spanish: string,
    german: string
}

type Exercise = {
    type: string,
    sentence: string,
    options: string[],
    correctOption: number,
    characterSentence: string
}

export class Lesson {
    exercises: Exercise[] = []
    vocabulary: Vocabulary[] = []
    //For example sentence, vocabulary or other types, maybe voice or something
    //The practicePage can use this to know which elements to display
    sequenceType: string = '' 
    lessonCompleted: boolean = false;
    currentExercise: number = 0
    lessonNumber = 0;
    intro: string = ''

    constructor() {
        
    }

    async getLesson(fileUrl: string, lessonNum: number) {
        const response = await fetch(fileUrl)
        const characterObject = await response.json()
        const foundLesson = characterObject.Lessons[lessonNum]

        this.lessonNumber = foundLesson.lessonNumber;
        this.intro = foundLesson.intro;

        if (!foundLesson) {
        throw new Error(`Lesson ${lessonNum} not found`)
        }

        // Map the JSON exercises into this.exercises
        this.exercises = (foundLesson.exercises ?? []).map((ex: any): Exercise => ({
        type: ex.type,
        sentence: ex.sentence,
        options: ex.options ?? [],
        correctOption: ex.correctOption,
        characterSentence: ex.characterSentence ?? '',
        }))

        // Map vocabulary
        this.vocabulary = (foundLesson.vocabulary ?? []).map((v: any): Vocabulary => ({
        spanish: v.spanish,
        german: v.german,
        }))

        // Reset progression state when a new lesson is loaded
        this.currentExercise = 0
        this.lessonCompleted = false
    }


    next() {
        this.currentExercise++;
        if(this.currentExercise >= this.exercises.length) {
            this.lessonCompleted = true;
            this.currentExercise--;
            return this.exercises[this.currentExercise];
        }
        return this.exercises[this.currentExercise]
    }

}