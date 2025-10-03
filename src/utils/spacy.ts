import { exec } from 'child_process';
import { AnalysesDataResponse } from '@/types';

export function SentimentAnalysis(stringValue: string, language: string): Promise<AnalysesDataResponse> {
    // Define the path to the Python script and the virtual environment
    //const pythonScriptPath = 'C:/Users/aeppl/PycharmProjects/spaCy/sentimentAnalysis.py';
    //const virtualEnvPath = 'C:/Users/aeppl/PycharmProjects/spaCy/venv';

    // Construct the command to execute the Python script within the virtual environment
    //const command = `${virtualEnvPath}/Scripts/python ${pythonScriptPath} "${stringValue}" ${functionName}`;
    if (stringValue.length == 0) return null;

    const functionName = language == 'German' ? 'text_sentimentanalysis_de' : 'text_sentimentanalysis';
    const scriptValueCleaned = stringValue.replace(/["]/g, '');
    const command = `python3 spacyrunner.py "${scriptValueCleaned}" ${functionName}`;

    return new Promise((resolve, reject) => {
        // Execute the command
        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.error(`Error executing Python script: ${error}`);
                reject(error);
            }

            if (stderr) {
                console.error(`Python script encountered an error: ${stderr}`);
                reject(stderr);
            }

            // Parse the output as a float
            try {
                const valueJson = JSON.parse(stdout);
                resolve(valueJson);
            } catch (error) {
                reject(error);
            }
        });
    });
}

const SpaCyPipeline = { SentimentAnalysis };
export default SpaCyPipeline;

/*
// Example usage
async function anotherJavaScriptFunction(value) {
    const result = await invokePythonSentimentAnalysis(value);
    console.log(`Received float value in another JavaScript function: ${result}`);

    // Perform further operations with the float value here
}

// <<<<Test>>>>: Call the JavaScript function to invoke the Python function
const testString = 'The Pizza i ate yesterday was horrible! It wasnt fresh and the ingridients were nasty.';
anotherJavaScriptFunction(testString);
*/
