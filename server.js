import express  from 'express';
import cors from 'cors';



const app = express()

app.use(cors())
app.use(express.json())

const BASE_HEADERS = {
    'accept': 'application/json, text/plain, */*',
    'accept-language': 'en-US,en;q=0.9',
    'origin': 'https://www.claro.com.br',
    'referer': 'https://www.claro.com.br/minha/publico/fatura-facil?srsltid=AfmBOooOiVFF04gI-ag0txa0NXl2_JMVqTad8R15G7ZdMS423OgjjYdj',
    'x-client-key': 'xztFeG6jppikbqaUUmWi4YmNspOKwSAg',
    'x-contract': ''

}

app.post('/api/iniciar', async (req, res) => {

    const { valorDocumento } = req.body;
    const cpf = valorDocumento;
    if (!cpf) {
        return res.status(400).json({ error: 'Cpf é obrigatório' })

    }

    const url = 'https://api.claro.com.br/unified/v1/easy-invoices/contracts'
    const headers = {
        ...BASE_HEADERS,
        'user-agent': 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
        'x-querystring': `document=${cpf}`
    };
    try {

        const response = await fetch(url, { headers })
        const data = await response.json()
    
        if (!response.ok) {
            return res.status(500).json({ error: 'Erro na Api Externa', details: data })
        }

        const quiz = data.quizQuestions

        if (!quiz) {
            return res.status(500).json({ error: 'Resposta da API não contém quizQuestions' });
        }


        return res.status(200).json({
            validationToken: quiz.validationToken,
            questions: quiz.questions.map(q => ({
                id: q.id,
                title: q.title,
                type: q.type,
                answers: q.answers
            })),
            timeToExpire: quiz.timeToExpire
        })

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})


app.post('/api/respostas', async (req, res) => {

    const { validationToken, answers, cpf } = req.body;
    if (!validationToken || !answers || !cpf) {
        return res.status(400).json({ error: 'validationToken, answers e cpf são obrigatórios' })
    }
    const url = `https://api.claro.com.br/unified/v1/easy-invoices/quiz/validation/questions/${validationToken}`;
    const headers = {
        ...BASE_HEADERS,
        'content-type': 'application/json',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
        'x-querystring': `document=${cpf}`
    };

    const body = { questions: answers }

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify(body)
        })

        const data = await response.json()
        console.log(data)
        if (!response.ok) {
            return res.status(response.status).json({ error: 'Erro na API externa', details: data });
        }

        return res.json({data, success: true})

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})

const PORT = process.env.PORT || 5005;

app.listen(PORT, () => {
    console.log("SERVER IS RUNNING...")
})